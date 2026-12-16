import TextField from "../../atoms/TextField/TextField";
import { type AuthLoginDTO, useAuthService } from "../../../services/useAuthService";
import { useFormik } from "formik";
import * as Yup from "yup";
import { FiPhone } from "react-icons/fi";
import { AUTH_STATE, HTTP_STATUS } from "../../../utils/types";
import Button from "../../atoms/Button/Button";
import { useState } from "react";
import { InputAdornment } from "@mui/material";
import { useSnackbar } from "../../../hooks/useSnackBar";
import { AUTH_TEXT } from "./authText";
import { AuthDivider, AuthHeader, AuthMethodSwitch, AuthStep, AuthSwitchPrompt } from "./AuthUI";

interface LoginWithPhoneProps {
  setPhone: (phone: string) => void;
  setAuthState: (authState: AUTH_STATE) => void;
  setIsRegisterFlow: (isRegisterFlow: boolean) => void;
}

const validationSchema = Yup.object({
  phone: Yup.string()
    .matches(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number")
    .required("Phone Number is required"),
});

const LoginWithPhone: React.FC<LoginWithPhoneProps> = ({
  setAuthState, setPhone, setIsRegisterFlow,
}) => {
  const authService = useAuthService();
  const { showSnackbar } = useSnackbar();
  const [isLoading, setIsLoading] = useState(false);

  const formik = useFormik<AuthLoginDTO>({
    initialValues: { phone: "" },
    validationSchema,
    onSubmit: async (values) => {
      try {
        setIsLoading(true);
        const response = await authService.sendOtp(values);
        if (response.status === HTTP_STATUS.OK) {
          setPhone(String(values.phone));
          setIsRegisterFlow(false);
          setAuthState(AUTH_STATE.OTP_VERIFICATION);
        }
      } catch {
        showSnackbar("error", "Failed to send OTP. Please try again.");
      } finally {
        setIsLoading(false);
      }
    },
  });

  return (
    <AuthStep onSubmit={() => formik.handleSubmit()}>
      <AuthHeader icon={<FiPhone />} title="Welcome back" subtitle="We'll text a one-time code to your number." />

      <AuthMethodSwitch value="phone" onChange={() => setAuthState(AUTH_STATE.LOGIN_WITH_EMAIL)} />

      <TextField
        className="auth-input"
        fullWidth name="phone" label="Mobile number"
        autoComplete="tel-national"
        inputMode="numeric"
        value={formik.values.phone}
        onChange={formik.handleChange} onBlur={formik.handleBlur}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <span
                className="flex items-center gap-1.5 text-sm font-semibold pr-2.5 mr-0.5"
                style={{ color: AUTH_TEXT.body, borderRight: `1px solid ${AUTH_TEXT.line}` }}
              >
                🇮🇳 +91
              </span>
            </InputAdornment>
          ),
        }}
        error={formik.touched.phone && Boolean(formik.errors.phone)}
        helperText={formik.touched.phone && formik.errors.phone ? String(formik.errors.phone) : ""}
      />

      <div className="mt-6">
        <Button
          variant="primaryContained" className="auth-cta" size="large" fullWidth
          onClick={() => formik.handleSubmit()}
          label={isLoading ? "Sending code…" : "Send code"}
          disabled={isLoading || !formik.values.phone}
        />
      </div>

      <AuthDivider label="New here?" />

      <AuthSwitchPrompt prompt="Build your portfolio in minutes." action="Create an account" onClick={() => setAuthState(AUTH_STATE.REGISTER)} />
    </AuthStep>
  );
};

export default LoginWithPhone;
