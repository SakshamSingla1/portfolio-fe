import TextField from "../../atoms/TextField/TextField";
import { useAuthService, type PasswordResetConfirmDTO } from "../../../services/useAuthService";
import { useFormik } from "formik";
import * as Yup from "yup";
import { useState } from "react";
import { FiKey, FiLock, FiEye, FiEyeOff } from "react-icons/fi";
import { AUTH_STATE, HTTP_STATUS } from "../../../utils/types";
import { useSearchParams } from "react-router-dom";
import { InputAdornment, IconButton } from "@mui/material";
import Button from "../../atoms/Button/Button";
import { useSnackbar } from "../../../hooks/useSnackBar";
import PasswordStrengthMeter from "../../atoms/PasswordStrengthMeter/PasswordStrengthMeter";
import { AUTH_TEXT } from "./authText";
import { AuthDivider, AuthHeader, AuthStep, AuthSwitchPrompt } from "./AuthUI";

interface ResetPasswordProps {
  setAuthState: (authState: AUTH_STATE) => void;
}

const validationSchema = Yup.object({
  token: Yup.string().required("Token is required"),
  newPassword: Yup.string()
    .required("Password is required")
    .min(6, "Password must be at least 6 characters"),
  confirmPassword: Yup.string()
    .required("Confirm Password is required")
    .oneOf([Yup.ref("newPassword")], "Passwords must match"),
});

const ResetPassword: React.FC<ResetPasswordProps> = ({ setAuthState }) => {
  const authService = useAuthService();
  const [isLoading, setIsLoading] = useState(false);
  const [searchParams] = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const { showSnackbar } = useSnackbar();

  const formik = useFormik<PasswordResetConfirmDTO>({
    initialValues: { token: searchParams.get("token") || "", newPassword: "", confirmPassword: "" },
    validationSchema,
    onSubmit: async (values) => {
      try {
        setIsLoading(true);
        const response = await authService.resetPassword({ token: values.token, newPassword: values.newPassword });
        if (response.status === HTTP_STATUS.OK) {
          setAuthState(AUTH_STATE.LOGIN_WITH_EMAIL);
          showSnackbar("success", "Password reset successful! You can now login with your new password.");
        } else {
          showSnackbar("error", "Password reset failed. Please try again.");
        }
      } catch {
        showSnackbar("error", "Password reset failed. Please try again.");
      } finally {
        setIsLoading(false);
      }
    },
  });

  const iconStyle = { color: AUTH_TEXT.icon };

  return (
    <AuthStep onSubmit={() => formik.handleSubmit()}>
      <AuthHeader icon={<FiKey />} title="Choose a new password" subtitle="Use at least 6 characters. A mix of letters, numbers and symbols is strongest." />

      <div className="space-y-4">
        <div>
                <TextField
                    className="auth-input"
                    fullWidth name="newPassword" type={showPassword ? "text" : "password"} label="New password"
                    autoComplete="new-password"
                    value={formik.values.newPassword} onChange={formik.handleChange} onBlur={formik.handleBlur}
                    InputProps={{
                        startAdornment: <InputAdornment position="start"><FiLock style={iconStyle} /></InputAdornment>,
                        endAdornment: (
                            <InputAdornment position="end">
                                <IconButton onClick={() => setShowPassword(!showPassword)} edge="end" size="small" style={iconStyle} aria-label={showPassword ? "Hide password" : "Show password"}>
                                    {showPassword ? <FiEyeOff /> : <FiEye />}
                                </IconButton>
                            </InputAdornment>
                        ),
                    }}
                    error={formik.touched.newPassword && Boolean(formik.errors.newPassword)}
                    helperText={formik.touched.newPassword && formik.errors.newPassword ? String(formik.errors.newPassword) : ""}
                />
                <PasswordStrengthMeter password={formik.values.newPassword || ""} className="auth-password-strength" />
</div>
        
                <TextField
                    className="auth-input"
                    fullWidth name="confirmPassword" type={showConfirmPassword ? "text" : "password"} label="Confirm new password"
                    autoComplete="new-password"
                    value={formik.values.confirmPassword} onChange={formik.handleChange} onBlur={formik.handleBlur}
                    InputProps={{
                        startAdornment: <InputAdornment position="start"><FiLock style={iconStyle} /></InputAdornment>,
                        endAdornment: (
                            <InputAdornment position="end">
                                <IconButton onClick={() => setShowConfirmPassword(!showConfirmPassword)} edge="end" size="small" style={iconStyle} aria-label={showConfirmPassword ? "Hide password" : "Show password"}>
                                    {showConfirmPassword ? <FiEyeOff /> : <FiEye />}
                                </IconButton>
                            </InputAdornment>
                        ),
                    }}
                    error={formik.touched.confirmPassword && Boolean(formik.errors.confirmPassword)}
                    helperText={formik.touched.confirmPassword && formik.errors.confirmPassword ? String(formik.errors.confirmPassword) : ""}
                />
      </div>
      {!formik.values.token && (
        <p className="mt-3 text-[12.5px]" style={{ color: "#fca5a5" }}>
          This reset link is missing its token. Request a new link from the sign-in screen.
        </p>
      )}

      <div className="mt-6">
        <Button
          label={isLoading ? "Saving…" : "Save new password"}
          variant="primaryContained" className="auth-cta" fullWidth size="large"
          disabled={isLoading} onClick={() => formik.handleSubmit()}
        />
      </div>

      <AuthDivider />

      <AuthSwitchPrompt prompt="Remembered it?" action="Sign in" onClick={() => setAuthState(AUTH_STATE.LOGIN_WITH_EMAIL)} />
    </AuthStep>
  );
};

export default ResetPassword;
