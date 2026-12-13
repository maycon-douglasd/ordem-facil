// Tipos dos dados do usuário (documento "usuarios/{uid}" no Firestore).

// Planos possíveis do app.
export type Plano = "gratis" | "profissional";

// Formulário "Minha empresa" (todos os campos são texto).
export interface EmpresaFormData {
    nomeEmpresa: string;
    cnpj: string;
    endereco: string;
}

// Documento do usuário no Firestore. Os campos opcionais podem não
// existir em contas antigas, por isso o app usa valores padrão ao ler.
export interface UsuarioConfig {
    plano?: Plano;
    criadoEm?: number;
    nomeEmpresa?: string;
    cnpj?: string;
    endereco?: string;
    notificacoesAtivas?: boolean;
}