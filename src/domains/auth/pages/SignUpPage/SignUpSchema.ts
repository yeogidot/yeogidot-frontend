import { z } from 'zod';

export const NICKNAME_ERROR_MESSAGE =
  '닉네임은 2~20자의 한글, 영문, 숫자, 밑줄만 사용할 수 있습니다.';

export const SignUpSchema = z
  .object({
    nickname: z
      .string()
      .transform(value => value.trim().normalize('NFC'))
      .pipe(
        z
          .string()
          .min(2, NICKNAME_ERROR_MESSAGE)
          .max(20, NICKNAME_ERROR_MESSAGE)
          .regex(/^[A-Za-z0-9_가-힣]+$/, NICKNAME_ERROR_MESSAGE)
      ),

    email: z
      .string()
      .trim()
      .min(1, '이메일을 입력해주세요.')
      .email('올바르지 않은 이메일 양식입니다.'),

    password: z
      .string()
      .min(8, '비밀번호는 8자 이상이어야 합니다.')
      .regex(/^(?=.*[A-Za-z])(?=.*\d)/, '영문과 숫자를 포함해야 합니다.'),

    passwordCheck: z.string().min(1, '비밀번호를 한 번 더 입력해주세요.'),

    agree: z.boolean().refine(value => value === true, {
      message: '개인정보 약관에 동의해야 합니다.',
    }),
  })
  .refine(data => data.password === data.passwordCheck, {
    message: '비밀번호가 일치하지 않습니다.',
    path: ['passwordCheck'],
  });
