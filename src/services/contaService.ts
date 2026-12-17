import {
    EmailAuthProvider,
    deleteUser,
    reauthenticateWithCredential,
    User,
} from "firebase/auth";
import {
    collection,
    deleteDoc,
    doc,
    getDocs,
    query,
    where,
    writeBatch,
} from "firebase/firestore";
import { db } from "../config/firebase";
import { getAuthErrorMessage } from "../utils/errorMessages";

// Coleções que guardam dados do usuário (todas têm o campo "donoId").
const COLECOES_DO_USUARIO = [
    "clientes",
    "servicos",
    "orcamentos",
    "ordens_servico",
    "despesas",
    "notificacoes",
];

// O Firestore aceita até 500 operações por lote; usamos menos por segurança.
const TAMANHO_LOTE = 400;

async function apagarColecaoDoUsuario(nomeColecao: string, donoId: string) {
    const q = query(collection(db, nomeColecao), where("donoId", "==", donoId));
    const snapshot = await getDocs(q);

    for (let i = 0; i < snapshot.docs.length; i += TAMANHO_LOTE) {
        const lote = writeBatch(db);
        snapshot.docs.slice(i, i + TAMANHO_LOTE).forEach((docSnap) => {
            lote.delete(docSnap.ref);
        });
        await lote.commit();
    }
}

// Apaga todos os dados do usuário e, por último, a conta de login.
// A senha é pedida de novo porque o Firebase exige login recente
// para operações sensíveis como excluir a conta.
export async function excluirContaEDados(user: User, senha: string): Promise<void> {
    if (!user.email) {
        throw new Error("Não foi possível confirmar sua conta. Saia e entre novamente.");
    }

    // 1) Confirma a senha ANTES de apagar qualquer coisa.
    try {
        const credencial = EmailAuthProvider.credential(user.email, senha);
        await reauthenticateWithCredential(user, credencial);
    } catch (error: any) {
        const codigo: string = error?.code ?? "";
        if (codigo === "auth/wrong-password" || codigo === "auth/invalid-credential") {
            throw new Error("Senha incorreta. Tente novamente.");
        }
        throw new Error(getAuthErrorMessage(codigo));
    }

    // 2) Apaga os dados do Firestore.
    try {
        for (const nomeColecao of COLECOES_DO_USUARIO) {
            await apagarColecaoDoUsuario(nomeColecao, user.uid);
        }
        await deleteDoc(doc(db, "usuarios", user.uid));
    } catch (error) {
        console.error("[contaService] Erro ao apagar dados:", error);
        throw new Error("Não foi possível apagar seus dados. Verifique sua conexão e tente novamente.");
    }

    // 3) Por último, apaga a conta de login.
    try {
        await deleteUser(user);
    } catch (error: any) {
        console.error("[contaService] Erro ao apagar conta:", error);
        throw new Error("Seus dados foram apagados, mas não foi possível encerrar a conta. Tente novamente.");
    }
}