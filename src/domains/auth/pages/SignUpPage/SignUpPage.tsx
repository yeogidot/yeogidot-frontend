import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import AuthField from '../../components/AuthField/AuthField';
import AuthPageLayout from '../../components/AuthPageLayout/AuthPageLayout';
import classes from './SignUpPage.module.css';
import Button from '@components/Buttons/Button/Button';
import { SignUpSchema } from './SignUpSchema';
import useModal from '@hooks/useModal';
import { authService } from 'src/apis/services/auth';
import { HttpError } from 'src/types/error.type';

type SignUpForm = z.infer<typeof SignUpSchema>;

export default function SignUpPage() {
  const navigate = useNavigate();
  const { openModal, modalElement } = useModal();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignUpForm>({
    resolver: zodResolver(SignUpSchema),
    mode: 'onChange',
  });

  const onSubmit = async (data: SignUpForm) => {
    try {
      await authService.signUp({
        nickname: data.nickname,
        email: data.email,
        password: data.password,
        password_check: data.passwordCheck,
        privacy_policy_agreed: data.agree,
      });

      openModal({
        title: '회원가입 완료',
        message: '회원가입이 완료되었습니다.\n로그인 페이지로 이동합니다.',
        confirmText: '로그인하기',
        onCancel: () =>
          navigate('/login', {
            viewTransition: true,
            state: { forward: true },
          }),
        onConfirm: () =>
          navigate('/login', {
            viewTransition: true,
            state: { forward: true },
          }),
      });
    } catch (error) {
      if (error instanceof HttpError) {
        if (error.status === 400) {
          setError(
            'email',
            { message: '이미 존재하는 이메일입니다.' },
            { shouldFocus: true }
          );
          return;
        }
        if (error.status === 409) {
          setError(
            'nickname',
            { message: '이미 사용 중인 닉네임입니다.' },
            { shouldFocus: true }
          );
          return;
        }

        const detail =
          typeof error.data === 'string' && error.data.trim()
            ? error.data
            : error.message;
        openModal({
          title: '회원가입 실패',
          message: `회원가입에 실패했습니다. (${error.status})\n${detail}`,
        });
        return;
      }

      openModal({
        title: '회원가입 실패',
        message:
          error instanceof Error
            ? error.message
            : '회원가입 중 오류가 발생했습니다.',
      });
    }
  };

  return (
    <AuthPageLayout
      title="회원가입"
      description="여기닷에서 여행의 순간을 기록해보세요."
      onBack={() =>
        navigate('/login', { viewTransition: true, state: { forward: false } })
      }
      compact
    >
      <form onSubmit={handleSubmit(onSubmit)} className={classes.form}>
        <AuthField
          label="닉네임"
          type="text"
          autoComplete="nickname"
          placeholder="2~20자, 한글·영문·숫자·밑줄"
          helperText="한글, 영문, 숫자, 밑줄을 사용해 2~20자로 입력해주세요."
          error={errors.nickname?.message}
          {...register('nickname')}
        />

        <AuthField
          label="이메일"
          type="email"
          autoComplete="email"
          placeholder="example@email.com"
          error={errors.email?.message}
          {...register('email')}
        />

        <AuthField
          label="비밀번호"
          type="password"
          autoComplete="new-password"
          placeholder="비밀번호를 입력해주세요"
          helperText="영문과 숫자를 포함한 8자 이상"
          error={errors.password?.message}
          {...register('password')}
        />

        <AuthField
          label="비밀번호 확인"
          type="password"
          autoComplete="new-password"
          placeholder="비밀번호를 다시 입력해주세요"
          error={errors.passwordCheck?.message}
          {...register('passwordCheck')}
        />

        <div className={classes.agreement}>
          <label className={classes.agreementLabel}>
            <input
              {...register('agree')}
              type="checkbox"
              className={classes.checkbox}
              aria-invalid={errors.agree ? true : undefined}
              aria-describedby={
                errors.agree ? 'privacy-policy-error' : undefined
              }
            />
            <span>
              <a
                href="https://lilac-crystal-fca.notion.site/2fdc68016f76806b90b0ec82a710b7c9"
                target="_blank"
                rel="noreferrer"
                className={classes.policyLink}
                onClick={event => event.stopPropagation()}
              >
                개인정보약관
              </a>
              에 동의합니다.
            </span>
          </label>

          {errors.agree && (
            <p
              id="privacy-policy-error"
              className={classes.agreementError}
              role="alert"
            >
              {errors.agree.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          className={classes.submitButton}
          disabled={isSubmitting}
        >
          {isSubmitting ? '가입 중...' : '회원가입'}
        </Button>
      </form>

      <p className={classes.logInPrompt}>
        이미 계정이 있으신가요?
        <Link
          to="/login"
          className={classes.logInLink}
          state={{ forward: false }}
          viewTransition
        >
          로그인
        </Link>
      </p>
      {modalElement}
    </AuthPageLayout>
  );
}
