import React, { useState } from "react";
import { AUTH_STATE } from "../../../utils/types";
import { FiClock, FiShield } from "react-icons/fi";
import { useAuthService } from "../../../services/useAuthService";
import { useAuthenticatedUser } from "../../../hooks/useAuthenticatedUser";
import { useNavigate } from "react-router-dom";
import Button from "../../atoms/Button/Button";
import { useSnackbar } from "../../../hooks/useSnackBar";
import { AUTH_TEXT } from "./authText";
import { AuthBack, AuthHeader, AuthStep, OtpCodeInput } from "./AuthUI";

interface TwoFactorVerificationProps {
    pendingToken: string;
    setAuthState: (authState: AUTH_STATE) => void;
}

const TwoFactorVerification: React.FC<TwoFactorVerificationProps> = ({ pendingToken, setAuthState }) => {
    const authService = useAuthService();
    const navigate = useNavigate();
    const { setAuthenticatedUser, setDefaultTheme, setRolePermissions } = useAuthenticatedUser();
    const { showSnackbar } = useSnackbar();

    const [totpCode, setTotpCode] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const handleVerify = async () => {
        if (totpCode.length < 6) {
            showSnackbar("error", "Please enter the 6-digit code from your authenticator app");
            return;
        }
        try {
            setIsLoading(true);
            const response = await authService.verify2Fa({ pendingToken, totpCode });
            const user = response.data.data;
            setAuthenticatedUser({
                id: user.id, fullName: user.fullName, userName: user.userName,
                email: user.email, phone: user.phone, roleId: user.roleId,
                roleName: user.roleName, status: user.status,
                emailVerified: user.emailVerified, phoneVerified: user.phoneVerified,
                isTwoFactorEnabled: user.isTwoFactorEnabled,
            });
            setDefaultTheme(user.defaultTheme);
            setRolePermissions(user.rolePermissions);
            navigate("dashboard");
            showSnackbar("success", "Login successful!");
        } catch {
            showSnackbar("error", "Invalid code. Please try again.");
            setTotpCode("");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <AuthStep onSubmit={() => { if (totpCode.length === 6 && !isLoading) handleVerify(); }}>
            <AuthBack label="Back to sign in" onClick={() => setAuthState(AUTH_STATE.LOGIN_WITH_EMAIL)} disabled={isLoading} />
            <AuthHeader
                icon={<FiShield />}
                eyebrow="2-step"
                title="Confirm it's you"
                subtitle="Open your authenticator app and enter the 6-digit code for PortfoliosBuilder."
            />

            <OtpCodeInput label="6-digit authenticator code" value={totpCode} onChange={setTotpCode} disabled={isLoading} />

            <div className="flex items-center gap-2 text-[12.5px] mb-6" style={{ color: AUTH_TEXT.muted }}>
                <FiClock size={13} /> Codes refresh every 30 seconds.
            </div>

            <Button
                label={isLoading ? "Verifying…" : "Verify and sign in"}
                variant="primaryContained" className="auth-cta"
                size="large"
                fullWidth
                disabled={isLoading || totpCode.length < 6}
                onClick={handleVerify}
            />
        </AuthStep>
    );
};

export default TwoFactorVerification;
