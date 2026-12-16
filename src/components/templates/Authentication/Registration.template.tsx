import TextField from "../../atoms/TextField/TextField";
import { type AuthRegisterDTO, useAuthService } from "../../../services/useAuthService";
import { useFormik } from "formik";
import * as Yup from "yup";
import { FiUserPlus } from "react-icons/fi";
import { AUTH_STATE } from "../../../utils/types";
import { userNameMaker } from "../../../utils/helper";
import Button from "../../atoms/Button/Button";
import { useState } from "react";
import { InputAdornment, IconButton } from "@mui/material";
import { FiLock, FiEye, FiEyeOff, FiUser, FiMail, FiPhone } from "react-icons/fi";
import { useSnackbar } from "../../../hooks/useSnackBar";
import { ROLES } from "../../../utils/constant";
import PasswordStrengthMeter from "../../atoms/PasswordStrengthMeter/PasswordStrengthMeter";
import { AUTH_TEXT } from "./authText";
import { AuthDivider, AuthHeader, AuthStep, AuthSwitchPrompt } from "./AuthUI";

interface RegisterTemplateProps {
    setEmail: (email: string) => void;
    setAuthState: (authState: AUTH_STATE) => void;
    setIsRegisterFlow: (isRegisterFlow: boolean) => void;
}

const validationSchema = Yup.object({
    fullName: Yup.string().required("Name is required"),
    email: Yup.string().email("Enter a valid email").required("Email is required"),
    phone: Yup.string()
        .required("Phone number is required")
        .matches(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"),
    password: Yup.string().min(6).required("Password is required"),
    confirmPassword: Yup.string()
        .required("Confirm Password is required")
        .oneOf([Yup.ref("password")], "Passwords must match"),
});

const RegisterTemplate: React.FC<RegisterTemplateProps> = ({
    setEmail, setAuthState, setIsRegisterFlow,
}) => {
    const authService = useAuthService();
    const { showSnackbar } = useSnackbar();
    const [showPassword, setShowPassword] = useState({ password: false, confirmPassword: false });
    const [isLoading, setIsLoading] = useState(false);

    const formik = useFormik<AuthRegisterDTO>({
        initialValues: { fullName: "", userName: "", email: "", phone: "", role: "", password: "", confirmPassword: "" },
        validationSchema,
        onSubmit: async (values) => {
            try {
                setIsLoading(true);
                const response = await authService.register({
                    ...values,
                    userName: userNameMaker(values.email),
                    role: ROLES.ADMIN,
                });
                if (response.status === 200) {
                    setEmail(values.email);
                    setIsRegisterFlow(true);
                    setAuthState(AUTH_STATE.OTP_VERIFICATION);
                    showSnackbar("success", "Registration successful.");
                }
            } catch {
                showSnackbar("error", "Registration failed. Please try again.");
            } finally {
                setIsLoading(false);
            }
        },
    });

    const iconStyle = { color: AUTH_TEXT.icon };

    return (
        <AuthStep onSubmit={() => formik.handleSubmit()}>
            <AuthHeader icon={<FiUserPlus />} title="Create your account" subtitle="Set up your portfolio workspace. It takes about a minute." />

            <div className="space-y-3.5">
                <TextField
                    className="auth-input"
                    fullWidth id="fullName" name="fullName" label="Full name"
                    autoComplete="name"
                    value={formik.values.fullName} onChange={formik.handleChange} onBlur={formik.handleBlur}
                    InputProps={{ startAdornment: <InputAdornment position="start"><FiUser style={iconStyle} /></InputAdornment> }}
                    error={formik.touched.fullName && !!formik.errors.fullName}
                    helperText={formik.touched.fullName && formik.errors.fullName ? String(formik.errors.fullName) : ""}
                />
                <TextField
                    className="auth-input"
                    fullWidth id="email" name="email" label="Email address"
                    autoComplete="email"
                    value={formik.values.email} onChange={formik.handleChange} onBlur={formik.handleBlur}
                    InputProps={{ startAdornment: <InputAdornment position="start"><FiMail style={iconStyle} /></InputAdornment> }}
                    error={formik.touched.email && !!formik.errors.email}
                    helperText={formik.touched.email && formik.errors.email ? String(formik.errors.email) : ""}
                />
                <TextField
                    className="auth-input"
                    fullWidth id="phone" name="phone" label="Mobile number"
                    autoComplete="tel-national" inputMode="numeric"
                    value={formik.values.phone} onChange={formik.handleChange} onBlur={formik.handleBlur}
                    InputProps={{ startAdornment: <InputAdornment position="start"><FiPhone style={iconStyle} /></InputAdornment> }}
                    error={formik.touched.phone && !!formik.errors.phone}
                    helperText={formik.touched.phone && formik.errors.phone ? String(formik.errors.phone) : ""}
                />
                <div>
                <TextField
                    className="auth-input"
                    fullWidth name="password" type={showPassword.password ? "text" : "password"} label="Password"
                    autoComplete="new-password"
                    value={formik.values.password} onChange={formik.handleChange} onBlur={formik.handleBlur}
                    InputProps={{
                        startAdornment: <InputAdornment position="start"><FiLock style={iconStyle} /></InputAdornment>,
                        endAdornment: (
                            <InputAdornment position="end">
                                <IconButton onClick={() => setShowPassword(p => ({ ...p, password: !p.password }))} edge="end" size="small" style={iconStyle} aria-label={showPassword.password ? "Hide password" : "Show password"}>
                                    {showPassword.password ? <FiEyeOff /> : <FiEye />}
                                </IconButton>
                            </InputAdornment>
                        ),
                    }}
                    error={formik.touched.password && Boolean(formik.errors.password)}
                    helperText={formik.touched.password && formik.errors.password ? String(formik.errors.password) : ""}
                />
                <PasswordStrengthMeter password={formik.values.password || ""} className="auth-password-strength" />
</div>
                
                <TextField
                    className="auth-input"
                    fullWidth name="confirmPassword" type={showPassword.confirmPassword ? "text" : "password"} label="Confirm password"
                    autoComplete="new-password"
                    value={formik.values.confirmPassword} onChange={formik.handleChange} onBlur={formik.handleBlur}
                    InputProps={{
                        startAdornment: <InputAdornment position="start"><FiLock style={iconStyle} /></InputAdornment>,
                        endAdornment: (
                            <InputAdornment position="end">
                                <IconButton onClick={() => setShowPassword(p => ({ ...p, confirmPassword: !p.confirmPassword }))} edge="end" size="small" style={iconStyle} aria-label={showPassword.confirmPassword ? "Hide password" : "Show password"}>
                                    {showPassword.confirmPassword ? <FiEyeOff /> : <FiEye />}
                                </IconButton>
                            </InputAdornment>
                        ),
                    }}
                    error={formik.touched.confirmPassword && Boolean(formik.errors.confirmPassword)}
                    helperText={formik.touched.confirmPassword && formik.errors.confirmPassword ? String(formik.errors.confirmPassword) : ""}
                />
            </div>

            <div className="mt-6">
                <Button
                    label={isLoading ? "Creating account…" : "Create account"}
                    variant="primaryContained" className="auth-cta" fullWidth size="large"
                    onClick={() => formik.handleSubmit()} disabled={isLoading}
                />
            </div>
            <p className="mt-3 text-[12px] text-center" style={{ color: AUTH_TEXT.faint }}>
                We'll send a code to your email to verify it.
            </p>

            <AuthDivider />

            <AuthSwitchPrompt prompt="Already have an account?" action="Sign in" onClick={() => setAuthState(AUTH_STATE.LOGIN_WITH_EMAIL)} />
        </AuthStep>
    );
};

export default RegisterTemplate;
