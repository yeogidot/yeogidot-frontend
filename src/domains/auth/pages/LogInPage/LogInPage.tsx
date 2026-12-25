import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import AuthField from '../../components/AuthField/AuthField';
import AuthPageLayout from '../../components/AuthPageLayout/AuthPageLayout';
import classes from './LogInPage.module.css';
import Button from '@components/Buttons/Button/Button';
import { authService } from 'src/apis/services/auth';
import type { LoginInput } from '../../types/auth.type';
import useModal from '@hooks/useModal';
import { HttpError } from 'src/types/error.type';

export default function LogInPage() {
  const navigate = useNavigate();
  const { openModal, modalElement } = useModal();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>();

  const onSubmit = async (data: LoginInput) => {
    try {
      const response = await authService.login({
        email: data.email.trim(),
        password: data.password,
      });

      if (response.data) {
        localStorage.setItem('accessToken', response.data.access_token);
        navigate('/my-travel', {
          viewTransition: true,
          state: { forward: true },
        });
      }
    } catch (error) {
      if (error instanceof HttpError) {
        if (error.status === 400) {
          setError(
            'password',
            { message: '이메일 또는 비밀번호를 확인해주세요.' },
            { shouldFocus: true }
          );
          return;
        }
        if (error.status === 403) {
          setError(
            'password',
            { message: '이메일 또는 비밀번호가 일치하지 않습니다.' },
            { shouldFocus: true }
          );
          return;
        }
        if (error.status === 404) {
          setError(
            'email',
            { message: '가입되지 않은 이메일입니다.' },
            { shouldFocus: true }
          );
          return;
        }

        const detail =
          typeof error.data === 'string' && error.data.trim()
            ? error.data
            : error.message;
        openModal({
          title: '로그인 실패',
          message: `로그인에 실패했습니다. (${error.status})\n${detail}`,
        });
        return;
      }

      openModal({
        title: '로그인 실패',
        message:
          error instanceof Error
            ? error.message
            : '로그인 중 오류가 발생했습니다.',
      });
    }
  };

  return (
    <AuthPageLayout
      title="로그인"
      description="여행의 순간을 다시 이어가세요."
      onBack={() => navigate(-1)}
      centered
    >
      <form onSubmit={handleSubmit(onSubmit)} className={classes.form}>
        <AuthField
          label="이메일"
          type="email"
          autoComplete="email"
          placeholder="example@email.com"
          error={errors.email?.message}
          {...register('email', { required: '이메일을 입력해주세요.' })}
        />

        <AuthField
          label="비밀번호"
          type="password"
          autoComplete="current-password"
          placeholder="비밀번호를 입력해주세요"
          error={errors.password?.message}
          {...register('password', { required: '비밀번호를 입력해주세요.' })}
        />

        <Button
          type="submit"
          className={classes.submitButton}
          disabled={isSubmitting}
        >
          {isSubmitting ? '로그인 중...' : '로그인'}
        </Button>
      </form>

      <p className={classes.signUpPrompt}>
        계정이 없으신가요?
        <Link
          to="/signup"
          className={classes.signUpLink}
          state={{ forward: true }}
          viewTransition
        >
          회원가입
        </Link>
      </p>
      {modalElement}
    </AuthPageLayout>
  );
}
