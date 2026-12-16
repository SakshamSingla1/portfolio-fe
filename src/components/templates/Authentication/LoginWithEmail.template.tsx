import TextField from "../../atoms/TextField/TextField";
import { useAuthenticatedUser } from "../../../hooks/useAuthenticatedUser";
import { type AuthLoginDTO, useAuthService } from "../../../services/useAuthService";
import { useNavigate } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import { useState } from "react";
import { FiEye, FiLock, FiMail, FiEyeOff } from "react-icons/fi";
import { AUTH_STATE } from "../../../utils/types";
import { InputAdornment, IconButton } from "@mui/material";
import Button from "../../atoms/Button/Button";
import { useSnackbar } from "../../../hooks/useSnackBar";
import { AUTH_TEXT } from "./authText";
import { AuthDivider, AuthHeader, AuthLink, AuthMethodSwitch, AuthNotice, AuthStep, AuthSwitchPrompt } from "./AuthUI";

interface LoginWithEmailProps {
    setAuthState: (authState: AUTH_STATE) => void;
    setPendingToken: (token: string) => void;
    /** Pre-fills the email field, e.g. right after registration OTP verification. */
    initialEmail?: string;
    /** Shows a "you're verified, now sign in" banner when arriving from registration OTP verification. */
    justVerified?: boolean;
}

const validationSchema = Yup.object({
    email: Yup.string().email("Please enter a valid email").required("Email is required"),
    password: Yup.string().required("Password is required"),
});

const LoginWithEmail: React.FC<LoginWithEmailProps> = ({ setAuthState, setPendingToken, initialEmail, justVerified }) => {
    const authService = useAuthService();
    const navigate = useNavigate();
    const { setAuthenticatedUser, setDefaultTheme, setRolePermissions } = useAuthenticatedUser();
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const { showSnackbar } = useSnackbar();

    const formik = useFormik<AuthLoginDTO>({
        initialValues: { email: initialEmail || "", password: "" },
        validationSchema,
        onSubmit: async (values) => {
            try {
                setIsLoading(true);
                const response = await authService.login(values);
                const user = response.data.data;
                if (user.twoFactorRequired) {
                    setPendingToken(user.pendingToken);
                    setAuthState(AUTH_STATE.TWO_FACTOR_VERIFY);
                    return;
                }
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
            } catch (err: unknown) {
                const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
                showSnackbar("error", msg || "Invalid email or password. Please try again.");
            } finally {
                setIsLoading(false);
            }
        },
    });

    return (
        <AuthStep onSubmit={() => formik.handleSubmit()}>
            {justVerified && <AuthNotice>Email verified. Sign in to continue.</AuthNotice>}
            <AuthHeader icon={<FiLock />} title="Welcome back" subtitle="Sign in to manage your portfolio." />

            <AuthMethodSwitch value="email" onChange={() => setAuthState(AUTH_STATE.LOGIN_WITH_PHONE)} />

            <div className="space-y-4">
                <TextField
                    className="auth-input"
                    fullWidth id="email" name="email" label="Email address"
                    autoComplete="email"
                    value={formik.values.email}
                    onChange={formik.handleChange} onBlur={formik.handleBlur}
                    InputProps={{
                        startAdornment: (
                            <InputAdornment position="start">
                                <FiMail style={{ color: AUTH_TEXT.icon }} />
                            </InputAdornment>
                        ),
                    }}
                    error={formik.touched.email && Boolean(formik.errors.email)}
                    helperText={formik.touched.email && formik.errors.email ? String(formik.errors.email) : ""}
                />

                <div>
                    <TextField
                        className="auth-input"
                        fullWidth name="password" label="Password"
                        autoComplete="current-password"
                        type={showPassword ? "text" : "password"}
                        value={formik.values.password}
                        onChange={formik.handleChange} onBlur={formik.handleBlur}
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position="start">
                                    <FiLock style={{ color: AUTH_TEXT.icon }} />
                                </InputAdornment>
                            ),
                            endAdornment: (
                                <InputAdornment position="end">
                                    <IconButton
                                        onClick={() => setShowPassword(!showPassword)}
                                        edge="end" size="small"
                                        aria-label={showPassword ? "Hide password" : "Show password"}
                                        style={{ color: AUTH_TEXT.icon }}
                                    >
                                        {showPassword ? <FiEyeOff /> : <FiEye />}
                                    </IconButton>
                                </InputAdornment>
                            ),
                        }}
                        error={formik.touched.password && Boolean(formik.errors.password)}
                        helperText={formik.touched.password && formik.errors.password ? String(formik.errors.password) : ""}
                    />
                    <div className="flex justify-end mt-2.5">
                        <AuthLink className="text-[13px]" onClick={() => setAuthState(AUTH_STATE.FORGOT_PASSWORD)}>
                            Forgot password?
                        </AuthLink>
                    </div>
                </div>
            </div>

            <div className="mt-6">
                <Button
                    label={isLoading ? "Signing in…" : "Sign in"}
                    onClick={() => formik.handleSubmit()}
                    variant="primaryContained" className="auth-cta"
                    size="large"
                    fullWidth
                    disabled={isLoading}
                />
            </div>

            <AuthDivider label="New here?" />

            <AuthSwitchPrompt prompt="Build your portfolio in minutes." action="Create an account" onClick={() => setAuthState(AUTH_STATE.REGISTER)} />
        </AuthStep>
    );
};

export default LoginWithEmail;
