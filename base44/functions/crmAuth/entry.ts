import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

export default async function(req: Request): Promise<Response> {
  try {
    const data = await req.json();
    const { action } = data;
    const base44 = createClientFromRequest(req);
    const svc = base44.asServiceRole;

    async function hashPassword(password: string, salt: string): Promise<string> {
      const enc = new TextEncoder();
      const keyMaterial = await crypto.subtle.importKey(
        'raw', enc.encode(password), { name: 'PBKDF2' }, false, ['deriveBits']
      );
      const bits = await crypto.subtle.deriveBits(
        { name: 'PBKDF2', salt: enc.encode(salt), iterations: 100000, hash: 'SHA-256' },
        keyMaterial, 256
      );
      return Array.from(new Uint8Array(bits)).map(b => b.toString(16).padStart(2, '0')).join('');
    }

    function generateSalt(): string {
      const arr = new Uint8Array(16);
      crypto.getRandomValues(arr);
      return Array.from(arr).map(b => b.toString(16).padStart(2, '0')).join('');
    }

    function sanitize(c: any): any {
      if (!c) return null;
      const { senha_hash, senha_salt, ...safe } = c;
      return safe;
    }

    // Verifies the requester is an approved admin Colaborador
    async function verifyAdmin(): Promise<Response | null> {
      const requesterId = data.requester_id;
      if (!requesterId) return Response.json({ error: 'Não autorizado' }, { status: 401 });
      try {
        const requester = await svc.entities.Colaborador.get(requesterId);
        if (!requester || requester.role !== 'admin' || requester.status !== 'aprovado') {
          return Response.json({ error: 'Acesso restrito a administradores' }, { status: 403 });
        }
      } catch {
        return Response.json({ error: 'Não autorizado' }, { status: 401 });
      }
      return null;
    }

    switch (action) {
      case 'bootstrap': {
        const existing = await svc.entities.Colaborador.list("-created_date", 1);
        if (existing && existing.length > 0) {
          return Response.json({ error: 'Sistema já inicializado' }, { status: 400 });
        }
        const salt = generateSalt();
        const hash = await hashPassword('ahw5taiP@2589!', salt);
        await svc.entities.Colaborador.create({
          nome_usuario: 'Admin',
          senha_hash: hash,
          senha_salt: salt,
          nome_completo: 'Administrador Master',
          email: '',
          role: 'admin',
          status: 'aprovado'
        });
        return Response.json({ success: true, message: 'Admin master criado. Usuário: Admin | Senha: ahw5taiP@2589!' });
      }

      case 'login': {
        const { nome_usuario, senha } = data;
        if (!nome_usuario || !senha) {
          return Response.json({ error: 'Usuário e senha são obrigatórios' }, { status: 400 });
        }
        const users = await svc.entities.Colaborador.filter({ nome_usuario }, undefined, 1);
        if (!users || users.length === 0) {
          return Response.json({ error: 'Usuário ou senha inválidos' }, { status: 401 });
        }
        const user = users[0];
        const hash = await hashPassword(senha, user.senha_salt);
        if (hash !== user.senha_hash) {
          return Response.json({ error: 'Usuário ou senha inválidos' }, { status: 401 });
        }
        if (user.status === 'pendente') {
          return Response.json({ error: 'Seu cadastro está aguardando aprovação do administrador' }, { status: 403 });
        }
        if (user.status === 'rejeitado') {
          return Response.json({ error: 'Seu cadastro foi rejeitado pelo administrador' }, { status: 403 });
        }
        return Response.json({ user: sanitize(user) });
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
        const authErr = await verifyAdmin();
        if (authErr) return authErr;
        const users = await svc.entities.Colaborador.list("nome_completo", 500);
        return Response.json({ users: (users || []).map(sanitize) });
      }

      case 'approveUser': {
        const authErr = await verifyAdmin();
        if (authErr) return authErr;
        await svc.entities.Colaborador.update(data.id, { status: 'aprovado' });
        return Response.json({ success: true });
      }

      case 'rejectUser': {
        const authErr = await verifyAdmin();
        if (authErr) return authErr;
        await svc.entities.Colaborador.update(data.id, { status: 'rejeitado' });
        return Response.json({ success: true });
      }

      case 'createUser': {
        const authErr = await verifyAdmin();
        if (authErr) return authErr;
        const { nome_usuario, senha, nome_completo, email, role } = data;
        if (!nome_usuario || !senha || !nome_completo) {
          return Response.json({ error: 'Nome de usuário, senha e nome completo são obrigatórios' }, { status: 400 });
        }
        const existing = await svc.entities.Colaborador.filter({ nome_usuario }, undefined, 1);
        if (existing && existing.length > 0) {
          return Response.json({ error: 'Nome de usuário já cadastrado' }, { status: 409 });
        }
        const salt = generateSalt();
        const hash = await hashPassword(senha, salt);
        const newUser = await svc.entities.Colaborador.create({
          nome_usuario, senha_hash: hash, senha_salt: salt,
          nome_completo, email: email || '', role: role || 'user', status: 'aprovado'
        });
        return Response.json({ success: true, user: sanitize(newUser) });
      }

      case 'updateRole': {
        const authErr = await verifyAdmin();
        if (authErr) return authErr;
        await svc.entities.Colaborador.update(data.id, { role: data.role });
        return Response.json({ success: true });
      }

      case 'changePassword': {
        const authErr = await verifyAdmin();
        if (authErr) return authErr;
        const { id, nova_senha } = data;
        if (!nova_senha) {
          return Response.json({ error: 'Nova senha é obrigatória' }, { status: 400 });
        }
        const salt = generateSalt();
        const hash = await hashPassword(nova_senha, salt);
        await svc.entities.Colaborador.update(id, { senha_hash: hash, senha_salt: salt });
        return Response.json({ success: true });
      }

      case 'deleteUser': {
        const authErr = await verifyAdmin();
        if (authErr) return authErr;
        await svc.entities.Colaborador.delete(data.id);
        return Response.json({ success: true });
      }

      default:
        return Response.json({ error: `Ação desconhecida: ${action}` }, { status: 400 });
    }
  } catch (error) {
    return Response.json({ error: error.message || 'Erro interno' }, { status: 500 });
  }
}