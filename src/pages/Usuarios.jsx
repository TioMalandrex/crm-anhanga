import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from '@/components/ui/alert-dialog';
import { useToast } from '@/components/ui/use-toast';
import { base44 } from '@/api/base44Client';
import { useCrmAuth } from '@/lib/CrmAuthContext';
import NovoUsuarioDialog from '@/components/usuarios/NovoUsuarioDialog';
import ResetSenhaDialog from '@/components/usuarios/ResetSenhaDialog';
import { UserPlus, Check, X, Trash2, KeyRound, Shield } from 'lucide-react';

const STATUS_CFG = {
  aprovado: { label: 'Aprovado', className: 'bg-green-100 text-green-700 border-green-200' },
  pendente: { label: 'Pendente', className: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
  rejeitado: { label: 'Rejeitado', className: 'bg-red-100 text-red-700 border-red-200' },
};

export default function Usuarios() {
  const { crmUser } = useCrmAuth();
  const { toast } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [novoOpen, setNovoOpen] = useState(false);
  const [resetUser, setResetUser] = useState(null);
  const [deleteUser, setDeleteUser] = useState(null);

  const loadUsers = async () => {
    try {
      const res = await base44.functions.invoke('crmAuth', { action: 'listUsers', requester_id: crmUser.id });
      setUsers(res.data.users || []);
    } catch {
      toast({ title: 'Erro ao carregar usuários', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadUsers(); }, []);

  const act = async (fn, okMsg, errMsg) => {
    try { await fn(); toast({ title: okMsg }); loadUsers(); }
    catch { toast({ title: errMsg, variant: 'destructive' }); }
  };

  const handleApprove = (id) => act(() => base44.functions.invoke('crmAuth', { action: 'approveUser', id, requester_id: crmUser.id }), 'Usuário aprovado!', 'Erro ao aprovar');
  const handleReject = (id) => act(() => base44.functions.invoke('crmAuth', { action: 'rejectUser', id, requester_id: crmUser.id }), 'Usuário rejeitado', 'Erro ao rejeitar');
  const handleDelete = async () => {
    if (!deleteUser) return;
    try {
      await base44.functions.invoke('crmAuth', { action: 'deleteUser', id: deleteUser.id, requester_id: crmUser.id });
      toast({ title: 'Usuário excluído' });
      setDeleteUser(null);
      loadUsers();
    } catch { toast({ title: 'Erro ao excluir', variant: 'destructive' }); }
  };
  const handleRoleChange = (id, role) => act(() => base44.functions.invoke('crmAuth', { action: 'updateRole', id, role, requester_id: crmUser.id }), 'Papel atualizado!', 'Erro ao atualizar');

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Usuários</h1>
          <p className="text-sm text-muted-foreground">
            {loading ? 'Carregando...' : `${users.length} colaborador(es)`}
          </p>
        </div>
        <Button onClick={() => setNovoOpen(true)}>
          <UserPlus className="h-4 w-4 mr-1" />
          Novo Usuário
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 border-4 border-muted border-t-primary rounded-full animate-spin" />
        </div>
      ) : users.length === 0 ? (
        <Card><CardContent className="py-16 text-center text-muted-foreground">Nenhum usuário cadastrado.</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {users.map((u) => {
            const st = STATUS_CFG[u.status] || STATUS_CFG.pendente;
            const isSelf = u.id === crmUser?.id;
            return (
              <Card key={u.id}>
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold">
                      {(u.nome_completo || u.nome_usuario || '?').charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium truncate">{u.nome_completo}</span>
                        {u.role === 'admin' && (
                          <Badge variant="outline" className="bg-primary/5"><Shield className="h-3 w-3 mr-1" />Admin</Badge>
                        )}
                        {u.role === 'gestor' && (
                          <Badge variant="outline" className="bg-primary/5"><Shield className="h-3 w-3 mr-1" />Gestor</Badge>
                        )}
                        {isSelf && <Badge variant="outline" className="text-muted-foreground">Você</Badge>}
                      </div>
                      <p className="text-xs text-muted-foreground">@{u.nome_usuario}{u.email ? ` • ${u.email}` : ''}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline" className={st.className}>{st.label}</Badge>

                    {u.status === 'pendente' && (
                      <>
                        <Button size="sm" variant="outline" className="h-8 text-green-600" onClick={() => handleApprove(u.id)}>
                          <Check className="h-3.5 w-3.5 mr-1" />Aprovar
                        </Button>
                        <Button size="sm" variant="outline" className="h-8 text-red-600" onClick={() => handleReject(u.id)}>
                          <X className="h-3.5 w-3.5 mr-1" />Rejeitar
                        </Button>
                      </>
                    )}
                    {u.status === 'rejeitado' && (
                      <Button size="sm" variant="outline" className="h-8 text-green-600" onClick={() => handleApprove(u.id)}>
                        <Check className="h-3.5 w-3.5 mr-1" />Aprovar
                      </Button>
                    )}
                    {u.status === 'aprovado' && !isSelf && (
                      <Select value={u.role} onValueChange={(v) => handleRoleChange(u.id, v)}>
                        <SelectTrigger className="h-8 w-32"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="user">Usuário</SelectItem>
                          <SelectItem value="gestor">Gestor</SelectItem>
                          <SelectItem value="admin">Admin</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                    {u.status === 'aprovado' && (
                      <>
                        <Button size="sm" variant="ghost" className="h-8" onClick={() => setResetUser(u)}>
                          <KeyRound className="h-3.5 w-3.5 mr-1" />Senha
                        </Button>
                        {!isSelf && (
                          <Button size="sm" variant="ghost" className="h-8 text-destructive" onClick={() => setDeleteUser(u)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <NovoUsuarioDialog open={novoOpen} onClose={() => setNovoOpen(false)} onCreated={() => { setNovoOpen(false); loadUsers(); }} />
      <ResetSenhaDialog user={resetUser} onClose={() => setResetUser(null)} onReset={() => { setResetUser(null); toast({ title: 'Senha redefinida!' }); }} />

      <AlertDialog open={!!deleteUser} onOpenChange={(v) => !v && setDeleteUser(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir usuário?</AlertDialogTitle>
            <p className="text-sm text-muted-foreground">
              Esta ação não pode ser desfeita. O usuário <strong>{deleteUser?.nome_completo}</strong> (@{deleteUser?.nome_usuario}) será removido permanentemente.
            </p>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}