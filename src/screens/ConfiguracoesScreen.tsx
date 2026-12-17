import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Linking,
    Modal,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../contexts/AuthContext";
import { auth } from "../config/firebase";
import { excluirContaEDados } from "../services/contaService";
import {
    buscarNotificacoesAtivas,
    definirNotificacoesAtivas,
} from "../services/usuarioService";
import { colors, radius, spacing } from "../theme/colors";
import { BackButton } from "../components/BackButton";

// Página pública com as instruções para solicitar a exclusão da conta e dos dados.
// É o mesmo link informado no formulário "Segurança dos dados" do Play Console.
const URL_EXCLUSAO_CONTA = "https://sites.google.com/view/ordem-facil-politicas";

const COR_PERIGO = "#D32F2F";

export function ConfiguracoesScreen({ navigation }: any) {
    const { user } = useAuth();
    const insets = useSafeAreaInsets();
    const [notificacoesAtivas, setNotificacoesAtivas] = useState(true);
    const [loading, setLoading] = useState(true);

    const [modalExclusaoVisivel, setModalExclusaoVisivel] = useState(false);
    const [senha, setSenha] = useState("");
    const [excluindo, setExcluindo] = useState(false);
    const [erroExclusao, setErroExclusao] = useState("");

    useEffect(() => {
        if (!user) return;

        async function carregar() {
            const ativas = await buscarNotificacoesAtivas(user!.uid);
            setNotificacoesAtivas(ativas);
            setLoading(false);
        }

        carregar();
    }, [user]);

    async function handleToggle(valor: boolean) {
        if (!user) return;
        setNotificacoesAtivas(valor);
        try {
            await definirNotificacoesAtivas(user.uid, valor);
        } catch (error) {
            // Se der erro ao salvar, reverte o toggle visualmente, para não
            // mostrar um estado que não foi realmente salvo no servidor.
            setNotificacoesAtivas(!valor);
        }
    }

    async function handleSolicitarExclusao() {
        try {
            await Linking.openURL(URL_EXCLUSAO_CONTA);
        } catch (error) {
            Alert.alert(
                "Não foi possível abrir a página",
                "Para solicitar a exclusão da sua conta, envie um e-mail para maycondouglas.d@outlook.com."
            );
        }
    }

    function abrirModalExclusao() {
        setSenha("");
        setErroExclusao("");
        setModalExclusaoVisivel(true);
    }

    function fecharModalExclusao() {
        if (excluindo) return;
        setModalExclusaoVisivel(false);
        setSenha("");
        setErroExclusao("");
    }

    async function confirmarExclusao() {
        if (!senha) {
            setErroExclusao("Digite sua senha para confirmar.");
            return;
        }

        // Usamos o usuário atual direto do Firebase (e não o do contexto),
        // porque logo após o cadastro o contexto guarda uma cópia que não
        // possui os métodos necessários para excluir a conta.
        const usuarioAtual = auth.currentUser;
        if (!usuarioAtual) {
            setErroExclusao("Sessão expirada. Saia e entre novamente.");
            return;
        }

        setExcluindo(true);
        setErroExclusao("");

        try {
            await excluirContaEDados(usuarioAtual, senha);
            // Sucesso: ao apagar a conta, o app percebe que ninguém está
            // logado e volta sozinho para a tela de Login.
        } catch (error: any) {
            setErroExclusao(error?.message ?? "Não foi possível excluir a conta.");
            setExcluindo(false);
        }
    }

    return (
        <View style={styles.flex}>
            <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>

                <View style={styles.headerRow}>
                    <View style={styles.backButtonWrapper}>
                        <BackButton onPress={() => navigation.goBack()} />
                    </View>

                    <Text style={styles.headerTitle}>Configurações</Text>
                </View>
            </View>

            <ScrollView style={styles.scrollArea} contentContainerStyle={styles.container}>
                <View style={styles.content}>
                    <View style={styles.optionRow}>

                        <View style={styles.optionTextContainer}>
                            <Text style={styles.optionTitle}>Notificações</Text>

                            <Text style={styles.optionDescricao}>
                                Receber avisos sobre orçamentos, ordens e lembretes.
                            </Text>
                        </View>

                        <Switch
                            value={notificacoesAtivas}
                            onValueChange={handleToggle}
                            disabled={loading}
                            trackColor={{ false: colors.border, true: colors.primary }}
                        />
                    </View>

                    <Text style={styles.secaoTitulo}>Conta</Text>

                    <TouchableOpacity
                        style={styles.optionRow}
                        onPress={handleSolicitarExclusao}
                        activeOpacity={0.7}
                    >
                        <View style={styles.optionTextContainer}>
                            <Text style={styles.optionTitle}>Solicitar exclusão da conta</Text>

                            <Text style={styles.optionDescricao}>
                                Abre a página com as instruções para apagar sua conta e seus dados.
                            </Text>
                        </View>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.optionRow, styles.optionRowEspaco]}
                        onPress={abrirModalExclusao}
                        activeOpacity={0.7}
                    >
                        <View style={styles.optionTextContainer}>
                            <Text style={[styles.optionTitle, styles.textoPerigo]}>
                                Excluir minha conta e dados
                            </Text>

                            <Text style={styles.optionDescricao}>
                                Apaga agora, aqui no app, sua conta e todos os seus dados.
                            </Text>
                        </View>
                    </TouchableOpacity>
                </View>
            </ScrollView>

            <Modal
                visible={modalExclusaoVisivel}
                transparent
                animationType="fade"
                onRequestClose={fecharModalExclusao}
            >
                <View style={styles.modalFundo}>
                    <View style={styles.modalCaixa}>
                        <Text style={styles.modalTitulo}>Excluir conta</Text>

                        <Text style={styles.modalTexto}>
                            Isso apaga sua conta e todos os seus dados: clientes, serviços,
                            orçamentos, ordens de serviço, despesas e configurações. Não é
                            possível desfazer.
                        </Text>

                        <Text style={styles.modalTexto}>
                            Para confirmar, digite sua senha:
                        </Text>

                        <TextInput
                            style={styles.modalInput}
                            value={senha}
                            onChangeText={setSenha}
                            placeholder="Senha"
                            placeholderTextColor={colors.textSecondary}
                            secureTextEntry
                            autoCapitalize="none"
                            autoCorrect={false}
                            editable={!excluindo}
                        />

                        {erroExclusao ? (
                            <Text style={styles.modalErro}>{erroExclusao}</Text>
                        ) : null}

                        <View style={styles.modalBotoes}>
                            <TouchableOpacity
                                style={[styles.modalBotao, styles.modalBotaoCancelar]}
                                onPress={fecharModalExclusao}
                                disabled={excluindo}
                                activeOpacity={0.7}
                            >
                                <Text style={styles.modalBotaoCancelarTexto}>Cancelar</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.modalBotao, styles.modalBotaoExcluir]}
                                onPress={confirmarExclusao}
                                disabled={excluindo}
                                activeOpacity={0.7}
                            >
                                {excluindo ? (
                                    <ActivityIndicator color="#FFFFFF" />
                                ) : (
                                    <Text style={styles.modalBotaoExcluirTexto}>Excluir</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    flex: { flex: 1, backgroundColor: colors.background },
    scrollArea: { flex: 1 },
    container: { flexGrow: 1 },
    header: {
        backgroundColor: colors.primary,
        paddingTop: spacing.lg,
        paddingBottom: spacing.md,
        paddingHorizontal: spacing.lg,
    },
    headerRow: {
        alignItems: "center",
        justifyContent: "center",
    },
    backButtonWrapper: {
        position: "absolute",
        left: 0,
        zIndex: 1,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: "700",
        color: colors.textInverse,
    },
    content: {
        padding: spacing.lg,
    },
    secaoTitulo: {
        fontSize: 13,
        fontWeight: "700",
        color: colors.textSecondary,
        marginTop: spacing.lg,
        marginBottom: spacing.sm,
        textTransform: "uppercase",
    },
    optionRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        backgroundColor: colors.surface,
        borderRadius: radius.md,
        padding: spacing.md,
    },
    optionRowEspaco: {
        marginTop: spacing.sm,
    },
    optionTextContainer: {
        flex: 1,
        marginRight: spacing.md,
    },
    optionTitle: {
        fontSize: 15,
        fontWeight: "600",
        color: colors.textPrimary,
    },
    textoPerigo: {
        color: COR_PERIGO,
    },
    optionDescricao: {
        fontSize: 12,
        color: colors.textSecondary,
        marginTop: spacing.xs,
    },
    modalFundo: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.5)",
        justifyContent: "center",
        padding: spacing.lg,
    },
    modalCaixa: {
        backgroundColor: colors.surface,
        borderRadius: radius.md,
        padding: spacing.lg,
    },
    modalTitulo: {
        fontSize: 18,
        fontWeight: "700",
        color: COR_PERIGO,
        marginBottom: spacing.sm,
    },
    modalTexto: {
        fontSize: 14,
        color: colors.textPrimary,
        marginBottom: spacing.sm,
    },
    modalInput: {
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        fontSize: 15,
        color: colors.textPrimary,
        backgroundColor: colors.background,
    },
    modalErro: {
        fontSize: 13,
        color: COR_PERIGO,
        marginTop: spacing.sm,
    },
    modalBotoes: {
        flexDirection: "row",
        justifyContent: "flex-end",
        marginTop: spacing.lg,
    },
    modalBotao: {
        minWidth: 100,
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.md,
        borderRadius: radius.md,
    },
    modalBotaoCancelar: {
        marginRight: spacing.sm,
    },
    modalBotaoCancelarTexto: {
        fontSize: 15,
        fontWeight: "600",
        color: colors.textSecondary,
    },
    modalBotaoExcluir: {
        backgroundColor: COR_PERIGO,
    },
    modalBotaoExcluirTexto: {
        fontSize: 15,
        fontWeight: "700",
        color: "#FFFFFF",
    },
});
