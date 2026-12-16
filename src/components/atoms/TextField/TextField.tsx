import MuiTextField, { type TextFieldProps } from "@mui/material/TextField";
import React from "react";
import { twMerge } from "tailwind-merge";

interface Props extends Omit<TextFieldProps, "label" | "helperText" | "error"> {
  label?: string;
  helperText?: string;
  error?: boolean;
  required?: boolean;
}

const TextField: React.FC<Props> = ({
  label,
  helperText,
  error,
  required,
  InputProps,
  className,
  id,
  ...props
}) => {
  const generatedId = React.useId();
  const inputId = id ?? generatedId;

  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label htmlFor={inputId} className="text-[13px] font-semibold ml-0.5 select-none tracking-tight text-[var(--color-neutral-700)]">
          {label} {required && <span className="text-[var(--color-error-500)] font-bold">*</span>}
        </label>
      )}

      <MuiTextField
        {...props}
        id={inputId}
        label=""
        error={error}
        helperText={null}
        variant="outlined"
        InputProps={{
          ...InputProps,
          readOnly: InputProps?.readOnly,
          className: twMerge(
            "w-full text-[15px] border border-[var(--color-neutral-300)] bg-[var(--color-neutral-0)] text-[var(--color-neutral-900)] hover:border-[var(--color-neutral-400)] focus-within:border-[var(--color-primary-500)] focus-within:ring-[3px] focus-within:ring-[var(--color-primary-500)]/15 !rounded-xl transition-[border-color,box-shadow] duration-150 ease-out",
            error && "border-[var(--color-error-400)] focus-within:border-[var(--color-error-500)] focus-within:ring-[var(--color-error-500)]/15",
            props.disabled && "bg-[var(--color-neutral-50)] border-[var(--color-neutral-200)] cursor-default hover:border-[var(--color-neutral-200)]",
            className
          ),
        }}
        sx={{
          "& .MuiInputBase-root": {
            color: "var(--color-neutral-900)",
          },
          "& .MuiOutlinedInput-notchedOutline": {
            border: "none",
          },
          "& input, & textarea": {
            padding: "12px 14px",
            color: "inherit",
            fontFamily: "inherit",
          },
          "& .MuiInputBase-input.Mui-disabled": {
            WebkitTextFillColor: "var(--color-neutral-700)",
          },
          "& svg": {
            color: "var(--color-neutral-400)",
            transition: "color 0.25s ease",
            "&:hover": {
              color: "var(--color-neutral-600)",
            }
          },
        }}
      />

      {error && helperText && (
        <span className="text-xs ml-0.5 text-[var(--color-error-500)] font-medium select-none animate-fade-in">
          {helperText}
        </span>
      )}
    </div>
  );
};

export default React.memo(TextField);
