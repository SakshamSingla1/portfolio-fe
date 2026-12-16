import React, { useEffect, useState } from "react";
import { AUTH_STATE, HTTP_STATUS } from "../../../utils/types";
import { FiMail, FiMessageSquare } from "react-icons/fi";
import { useAuthService } from "../../../services/useAuthService";
import { useAuthenticatedUser } from "../../../hooks/useAuthenticatedUser";
import { useNavigate } from "react-router-dom";
import Button from "../../atoms/Button/Button";
import { useSnackbar } from "../../../hooks/useSnackBar";
import { AUTH_TEXT } from "./authText";
import { AuthBack, AuthHeader, AuthLink, AuthStep, OtpCodeInput } from "./AuthUI";

interface OTPVerificationTemplateProps {
    phone?: string;
    email?: string;
    setAuthState: (authState: AUTH_STATE) => void;
    isRegisterFlow?: boolean;
    setIsRegisterFlow: (val: boolean) => void;
    setVerifiedEmail?: (email: string) => void;
}

const OTPVerificationTemplate: React.FC<OTPVerificationTemplateProps> = ({
    phone, email, setAuthState, isRegisterFlow = false, setIsRegisterFlow, setVerifiedEmail,
}) => {
    const authService = useAuthService();
    const navigate = useNavigate();
    const { setAuthenticatedUser, setDefaultTheme, setRolePermissions } = useAuthenticatedUser();
    const { showSnackbar } = useSnackbar();

    const [otp, setOtp] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [timer, setTimer] = useState(30);

    useEffect(() => {
        if (timer === 0) return;
        const id = setTimeout(() => setTimer(t => t - 1), 1000);
        return () => clearTimeout(id);
    }, [timer]);

    const handleVerify = async () => {
        if (otp.length < 6) { showSnackbar("error", "Please enter a valid 6-digit OTP"); return; }
        try {
            setIsLoading(true);
            if (isRegisterFlow) {
                // The registration OTP-verify endpoint (auth/verify-otp) only ever returns a
                // plain confirmation message (ResponseModel<String>) — no token/user session
                // is issued here, so we cannot log the user in directly from this response.
                // The best we can do is hand them back to the login form with their email
                // pre-filled and a clear "you're verified, now sign in" message.
                const response = await authService.verifyOtp({ email: email || "", otp });
                if (response.status === HTTP_STATUS.OK) {
                    setIsRegisterFlow(false);
                    setVerifiedEmail?.(email || "");
                    setAuthState(AUTH_STATE.LOGIN_WITH_EMAIL);
                    showSnackbar("success", "Email verified! Please log in to continue.");
                }
            } else {
                const response = await authService.login({ phone: phone || "", otp });
                if (response.status === HTTP_STATUS.OK) {
                    const user = response.data.data;
                    setAuthenticatedUser({
                        id: user.id, fullName: user.fullName, userName: user.userName,
                        email: user.email, phone: user.phone, roleId: user.roleId,
                        roleName: user.roleName, status: user.status,
                        emailVerified: user.emailVerified, phoneVerified: user.phoneVerified,
                    });
                    setDefaultTheme(user.defaultTheme);
                    setRolePermissions(user.rolePermissions);
                    navigate("dashboard");
                    showSnackbar("success", "Login successful!");
                }
            }
        } catch {
            showSnackbar("error", "Invalid OTP. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleResend = async () => {
        try {
            setIsLoading(true);
            if (isRegisterFlow) await authService.resendOtp({ email: email || "" });
            else await authService.sendOtp({ phone: phone || "" });
            setTimer(30);
        } catch {
            showSnackbar("error", "Failed to resend OTP. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <AuthStep onSubmit={() => { if (otp.length === 6 && !isLoading) handleVerify(); }}>
            <AuthBack
                label="Back"
                onClick={() => setAuthState(isRegisterFlow ? AUTH_STATE.REGISTER : AUTH_STATE.LOGIN_WITH_PHONE)}
                disabled={isLoading}
            />
            <AuthHeader
                icon={isRegisterFlow ? <FiMail /> : <FiMessageSquare />}
                title={isRegisterFlow ? "Check your email" : "Enter your code"}
                subtitle={
                    <>
                        We sent a 6-digit code to{" "}
                        <span className="font-semibold" style={{ color: AUTH_TEXT.strong }}>
                            {phone ? `+91 ${phone}` : email}
                        </span>
                    </>
                }
            />

            <OtpCodeInput label="6-digit verification code" value={otp} onChange={setOtp} disabled={isLoading} />

            <div className="flex justify-between items-center text-[13px] mb-6">
                <span style={{ color: AUTH_TEXT.muted }}>
                    {timer > 0 ? (
                        <>Resend available in <span className="tabular-nums font-semibold" style={{ color: AUTH_TEXT.body }}>0:{String(timer).padStart(2, "0")}</span></>
                    ) : (
                        "Didn't get it?"
                    )}
                </span>
                {timer === 0 && (
                    <AuthLink onClick={handleResend} disabled={isLoading}>
                        Resend code
                    </AuthLink>
                )}
            </div>

            <Button
                label={isLoading ? "Verifying…" : isRegisterFlow ? "Verify email" : "Verify and sign in"}
                variant="primaryContained" className="auth-cta" fullWidth size="large"
                disabled={isLoading || otp.length < 6}
                onClick={handleVerify}
            />
        </AuthStep>
    );
};

export default OTPVerificationTemplate;
