import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { base44 } from '@/api/base44Client';
import { Landmark, Loader2, CheckCircle2 } from 'lucide-react';

export default function CrmRegistro() {
  const [form, setForm] = useState({ nome_usuario: '', senha: '', confirma: '', nome_completo: '', email: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const set = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.senha !== form.confirma) { setError('As senhas não coincidem'); return; }
    if (form.senha.length < 6) { setError('A senha deve ter no mínimo 6 caracteres'); return; }
    setLoading(true);
    try {
      await base44.functions.invoke('crmAuth', {
        action: 'register',
        nome_usuario: form.nome_usuario,
        senha: form.senha,
        nome_completo: form.nome_completo,
        email: form.email,
      });
      setDone(true);
    } catch (err) {
      setError(err?.response?.data?.error || 'Erro ao cadastrar');
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30 px-4">
        <Card className="w-full max-w-md text-center">
          <CardContent className="pt-6">
            <CheckCircle2 className="mx-auto h-12 w-12 text-green-500" />
            <h2 className="mt-4 text-lg font-semibold">Cadastro realizado!</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Sua solicitação foi enviada. Aguarde a aprovação do administrador para acessar o sistema.
            </p>
            <Button asChild className="mt-4">
              <Link to="/crm/login">Voltar para o login</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 px-4 py-8">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Landmark className="h-6 w-6" />
          </div>
          <CardTitle className="text-xl">Solicitar Cadastro</CardTitle>
          <p className="text-sm text-muted-foreground">Seu cadastro será analisado pelo administrador</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Nome completo *</Label>
              <Input value={form.nome_completo} onChange={(e) => set('nome_completo', e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Nome de usuário *</Label>
              <Input value={form.nome_usuario} onChange={(e) => set('nome_usuario', e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label>E-mail</Label>
              <Input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Senha *</Label>
              <Input type="password" value={form.senha} onChange={(e) => set('senha', e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Confirmar senha *</Label>
              <Input type="password" value={form.confirma} onChange={(e) => set('confirma', e.target.value)} required />
            </div>
            {error && (
              <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</div>
            )}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? <><Loader2 className="h-4 w-4 mr-1 animate-spin" /> Enviando...</> : 'Solicitar cadastro'}
            </Button>
          </form>
          <div className="mt-4 text-center text-sm">
            <Link to="/crm/login" className="text-primary hover:underline">Já tem conta? Fazer login</Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}