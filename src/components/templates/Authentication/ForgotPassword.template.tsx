import TextField from "../../atoms/TextField/TextField";
import { useAuthService } from "../../../services/useAuthService";
import { useFormik } from "formik";
import * as Yup from "yup";
import { FiKey, FiMail } from "react-icons/fi";
import { AUTH_STATE, HTTP_STATUS } from "../../../utils/types";
import Button from "../../atoms/Button/Button";
import { useState } from "react";
import { InputAdornment } from "@mui/material";
import { useSnackbar } from "../../../hooks/useSnackBar";
import { AUTH_TEXT } from "./authText";
import { AuthBack, AuthDivider, AuthHeader, AuthStep, AuthSwitchPrompt } from "./AuthUI";

interface ForgotPasswordProps {
    setAuthState: (authState: AUTH_STATE) => void;
}

const validationSchema = Yup.object({
    email: Yup.string().email("Invalid email address").required("Email is required"),
});

const ForgotPassword: React.FC<ForgotPasswordProps> = ({ setAuthState }) => {
    const authService = useAuthService();
    const { showSnackbar } = useSnackbar();
    const [isLoading, setIsLoading] = useState(false);

    const formik = useFormik<{ email: string }>({
        initialValues: { email: "" },
        validationSchema,
        onSubmit: async (values) => {
            try {
                setIsLoading(true);
                const response = await authService.forgotPassword(values);
                if (response.status === HTTP_STATUS.OK) {
                    setAuthState(AUTH_STATE.LOGIN_WITH_EMAIL);
                    showSnackbar("success", "Password reset link sent to your email");
                }
            } catch {
                showSnackbar("error", "Failed to send reset link. Please try again.");
            } finally {
                setIsLoading(false);
            }
        },
    });

    return (
        <AuthStep onSubmit={() => formik.handleSubmit()}>
            <AuthBack label="Back to sign in" onClick={() => setAuthState(AUTH_STATE.LOGIN_WITH_EMAIL)} />
            <AuthHeader icon={<FiKey />} title="Forgot your password?" subtitle="Enter the email you signed up with and we'll send you a reset link." />

            <TextField
                className="auth-input"
                fullWidth name="email" label="Email address"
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

            <div className="mt-6">
                <Button
                    label={isLoading ? "Sending link…" : "Send reset link"}
                    variant="primaryContained" className="auth-cta" fullWidth size="large"
                    onClick={() => formik.handleSubmit()} disabled={isLoading}
                />
            </div>

            <AuthDivider />

            <AuthSwitchPrompt prompt="Remembered it?" action="Sign in" onClick={() => setAuthState(AUTH_STATE.LOGIN_WITH_EMAIL)} />
        </AuthStep>
    );
};

export default ForgotPassword;
