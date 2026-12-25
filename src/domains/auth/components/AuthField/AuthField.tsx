import { forwardRef, useId, type InputHTMLAttributes } from 'react';
import classes from './AuthField.module.css';

type AuthFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  helperText?: string;
};

const AuthField = forwardRef<HTMLInputElement, AuthFieldProps>(
  function AuthField(
    { label, error, helperText, id, className = '', ...props },
    ref
  ) {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const messageId = `${inputId}-message`;
    const message = error ?? helperText;

    return (
      <div className={classes.field}>
        <label htmlFor={inputId} className={classes.label}>
          {label}
        </label>
        <input
          {...props}
          ref={ref}
          id={inputId}
          className={`${classes.input} ${error ? classes.inputError : ''} ${className}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
        />
        {message && (
          <p
            id={messageId}
            className={`${classes.message} ${error ? classes.error : ''}`}
            role={error ? 'alert' : undefined}
          >
            {message}
          </p>
        )}
      </div>
    );
  }
);

export default AuthField;
