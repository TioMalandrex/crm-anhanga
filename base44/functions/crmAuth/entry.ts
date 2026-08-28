import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import {
  signJWT, hashPassword, generateSalt, generateRandomPassword,
  sanitize, verifyAdminFromToken, verifyUserFromToken,
  isRateLimited, recordFailedAttempt, resetAttempts,
  PBKDF2_ITERATIONS
} from '../../shared/crmAuthUtils.ts';
import { logAudit, extractIP } from '../../shared/auditUtils.ts';

const JWT_SECRET = process.env.CRM_JWT_SECRET || 'dev-fallback-change-in-prod';
const VALID_ROLES = ['admin', 'gestor', 'user'];

export default async function(req: Request): Promise<Response> {
  try {
    const data = await req.json();
    const { action } = data;
    const base44 = createClientFromRequest(req);
    const svc = base44.asServiceRole;
    const token = data._token;

    switch (action) {
      case 'bootstrap': {
        const existing = await svc.entities.Colaborador.list("-created_date", 1);
        if (existing && existing.length > 0) {
          return Response.json({ error: 'Sistema já inicializado' }, { status: 400 });
        }
        const password = generateRandomPassword(16);
        const salt = generateSalt();
        const hash = await hashPassword(password, salt);
        await svc.entities.Colaborador.create({
          nome_usuario: 'Admin',
          senha_hash: hash,
          senha_salt: salt,
          nome_completo: 'Administrador Master',
          email: '',
          role: 'admin',
          status: 'aprovado'
        });
        return Response.json({ success: true, message: `Admin master criado. Usuário: Admin | Senha: ${password}` });
      }

      case 'login': {
        const { nome_usuario, senha } = data;
        if (!nome_usuario || !senha) {
          return Response.json({ error: 'Usuário e senha são obrigatórios' }, { status: 400 });
        }
        if (isRateLimited(nome_usuario)) {
          return Response.json({ error: 'Muitas tentativas. Tente novamente em 15 minutos.' }, { status: 429 });
        }
        const users = await svc.entities.Colaborador.filter({ nome_usuario }, undefined, 1);
        if (!users || users.length === 0) {
          recordFailedAttempt(nome_usuario);
          await logAudit(svc, { colaborador_id: '', colaborador_nome: nome_usuario, event_type: 'login_failed', entity_type: 'sessao', action: 'login', ip: extractIP(req) });
          return Response.json({ error: 'Usuário ou senha inválidos' }, { status: 401 });
        }
        const user = users[0];
        // Verify password with PBKDF2
        const hash = await hashPassword(senha, user.senha_salt, PBKDF2_ITERATIONS);
        if (hash !== user.senha_hash) {
          recordFailedAttempt(nome_usuario);
          await logAudit(svc, { colaborador_id: user.id, colaborador_nome: user.nome_completo || user.nome_usuario, event_type: 'login_failed', entity_type: 'sessao', action: 'login', ip: extractIP(req) });
          return Response.json({ error: 'Usuário ou senha inválidos' }, { status: 401 });
        }
        if (user.status === 'pendente') {
          return Response.json({ error: 'Seu cadastro está aguardando aprovação do administrador' }, { status: 403 });
        }
        if (user.status === 'rejeitado') {
          return Response.json({ error: 'Seu cadastro foi rejeitado pelo administrador' }, { status: 403 });
        }
        // Issue JWT
        const jwt = await signJWT(
          { colaborador_id: user.id, role: user.role, status: user.status },
          JWT_SECRET
        );
        resetAttempts(nome_usuario);
        await svc.entities.Colaborador.update(user.id, { last_seen: new Date().toISOString() }).catch(() => {});
        await logAudit(svc, { colaborador_id: user.id, colaborador_nome: user.nome_completo || user.nome_usuario, event_type: 'login', entity_type: 'sessao', action: 'login', ip: extractIP(req) });
        return Response.json({ user: sanitize(user), token: jwt });
      }

      case 'register': {
        const { nome_usuario, senha, nome_completo, email } = data;
        if (!nome_usuario || !senha || !nome_completo) {
          return Response.json({ error: 'Nome de usuário, senha e nome completo são obrigatórios' }, { status: 400 });
        }
        const existing = await svc.entities.Colaborador.filter({ nome_usuario }, undefined, 1);
        if (existing && existing.length > 0) {
          return Response.json({ error: 'Nome de usuário já cadastrado' }, { status: 409 });
        }
        const salt = generateSalt();
        const hash = await hashPassword(senha, salt);
        await svc.entities.Colaborador.create({
          nome_usuario, senha_hash: hash, senha_salt: salt,
          nome_completo, email: email || '', role: 'user', status: 'pendente'
        });
        return Response.json({ success: true, message: 'Cadastro realizado! Aguarde aprovação.' });
      }

      case 'listUsers': {
        const auth = await verifyAdminFromToken(svc, token, JWT_SECRET);
        if (!auth.ok) return auth.response;
        const users = await svc.entities.Colaborador.list("nome_completo", 500);
        return Response.json({ users: (users || []).map(sanitize) });
      }

      case 'approveUser': {
        const auth = await verifyAdminFromToken(svc, token, JWT_SECRET);
        if (!auth.ok) return auth.response;
        await svc.entities.Colaborador.update(data.id, { status: 'aprovado' });
        return Response.json({ success: true });
      }

      case 'rejectUser': {
        const auth = await verifyAdminFromToken(svc, token, JWT_SECRET);
        if (!auth.ok) return auth.response;
        await svc.entities.Colaborador.update(data.id, { status: 'rejeitado' });
        return Response.json({ success: true });
      }

      case 'createUser': {
        const auth = await verifyAdminFromToken(svc, token, JWT_SECRET);
        if (!auth.ok) return auth.response;
        const { nome_usuario, senha, nome_completo, email, role } = data;
        if (!nome_usuario || !senha || !nome_completo) {
          return Response.json({ error: 'Nome de usuário, senha e nome completo são obrigatórios' }, { status: 400 });
        }
        const finalRole = VALID_ROLES.includes(role) ? role : 'user';
        const existing = await svc.entities.Colaborador.filter({ nome_usuario }, undefined, 1);
        if (existing && existing.length > 0) {
          return Response.json({ error: 'Nome de usuário já cadastrado' }, { status: 409 });
        }
        const salt = generateSalt();
        const hash = await hashPassword(senha, salt);
        const newUser = await svc.entities.Colaborador.create({
          nome_usuario, senha_hash: hash, senha_salt: salt,
          nome_completo, email: email || '', role: finalRole, status: 'aprovado'
        });
        return Response.json({ success: true, user: sanitize(newUser) });
      }

      case 'updateRole': {
        const auth = await verifyAdminFromToken(svc, token, JWT_SECRET);
        if (!auth.ok) return auth.response;
        if (!VALID_ROLES.includes(data.role)) {
          return Response.json({ error: 'Papel inválido. Use: admin, gestor ou user' }, { status: 400 });
        }
        const target = await svc.entities.Colaborador.get(data.id);
        if ((target as any)?.nome_usuario === 'Admin') {
          return Response.json({ error: 'O administrador master não pode ter o papel alterado' }, { status: 403 });
        }
        await svc.entities.Colaborador.update(data.id, { role: data.role });
        return Response.json({ success: true });
      }

      case 'changePassword': {
        const auth = await verifyAdminFromToken(svc, token, JWT_SECRET);
        if (!auth.ok) return auth.response;
        const { id, nova_senha } = data;
        if (!nova_senha) {
          return Response.json({ error: 'Nova senha é obrigatória' }, { status: 400 });
        }
        const target = await svc.entities.Colaborador.get(id);
        if ((target as any)?.nome_usuario === 'Admin') {
          return Response.json({ error: 'O administrador master não pode ter a senha alterada' }, { status: 403 });
        }
        const salt = generateSalt();
        const hash = await hashPassword(nova_senha, salt);
        // Audit trail: record who changed the password and when
        const auditNote = `[Senha redefinida por admin ${auth.colaborador_id} em ${new Date().toISOString()}]`;
        const existingObs = (target as any)?.observacoes || '';
        await svc.entities.Colaborador.update(id, {
          senha_hash: hash,
          senha_salt: salt,
          observacoes: existingObs ? `${existingObs}\n${auditNote}` : auditNote
        });
        return Response.json({ success: true });
      }

      case 'deleteUser': {
        const auth = await verifyAdminFromToken(svc, token, JWT_SECRET);
        if (!auth.ok) return auth.response;
        const target = await svc.entities.Colaborador.get(data.id);
        if ((target as any)?.nome_usuario === 'Admin') {
          return Response.json({ error: 'O administrador master não pode ser excluído' }, { status: 403 });
        }
        await svc.entities.Colaborador.delete(data.id);
        return Response.json({ success: true });
      }

      case 'heartbeat': {
        const auth = await verifyUserFromToken(svc, token, JWT_SECRET);
        if (!auth.ok) return auth.response;
        await svc.entities.Colaborador.update(auth.colaborador_id, { last_seen: new Date().toISOString() });
        return Response.json({ success: true });
      }

      case 'resetMasterPassword': {
        const { secret, nova_senha } = data;
        if (!secret || secret !== JWT_SECRET) {
          return Response.json({ error: 'Não autorizado' }, { status: 403 });
        }
        if (!nova_senha) {
          return Response.json({ error: 'Nova senha é obrigatória' }, { status: 400 });
        }
        const admins = await svc.entities.Colaborador.filter({ nome_usuario: 'Admin' }, undefined, 1);
        if (!admins || admins.length === 0) {
          return Response.json({ error: 'Admin master não encontrado' }, { status: 404 });
        }
        const admin = admins[0];
        const salt = generateSalt();
        const hash = await hashPassword(nova_senha, salt);
        await svc.entities.Colaborador.update(admin.id, {
          senha_hash: hash,
          senha_salt: salt,
        });
        return Response.json({ success: true });
      }

      case 'logout': {
        const auth = await verifyUserFromToken(svc, token, JWT_SECRET);
        if (auth.ok) {
          await svc.entities.Colaborador.update(auth.colaborador_id, { last_seen: null }).catch(() => {});
          await logAudit(svc, { colaborador_id: auth.colaborador_id, colaborador_nome: auth.colaborador.nome_completo || auth.colaborador.nome_usuario, event_type: 'logout', entity_type: 'sessao', action: 'logout', ip: extractIP(req) });
        }
        return Response.json({ success: true });
      }

      default:
        return Response.json({ error: `Ação desconhecida: ${action}` }, { status: 400 });
    }
  } catch (error) {
    return Response.json({ error: (error as Error).message || 'Erro interno' }, { status: 500 });
  }
}