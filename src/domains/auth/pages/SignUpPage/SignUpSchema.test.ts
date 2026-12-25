import { describe, expect, it } from 'vitest';
import { NICKNAME_ERROR_MESSAGE, SignUpSchema } from './SignUpSchema';

const validInput = {
  nickname: '바다여행',
  email: 'travel@example.com',
  password: 'password1',
  passwordCheck: 'password1',
  agree: true,
};

describe('SignUpSchema', () => {
  it('유효한 회원가입 입력을 통과시키고 닉네임의 앞뒤 공백을 제거한다', () => {
    const result = SignUpSchema.safeParse({
      ...validInput,
      nickname: '  바다여행  ',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.nickname).toBe('바다여행');
    }
  });

  it('분해된 한글 닉네임을 NFC로 정규화한다', () => {
    const result = SignUpSchema.safeParse({
      ...validInput,
      nickname: '바다여행'.normalize('NFD'),
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.nickname).toBe('바다여행'.normalize('NFC'));
    }
  });

  it.each(['한', '가'.repeat(21), '바다 여행', '바다!', ''])(
    '형식에 맞지 않는 닉네임 %s을 거부한다',
    nickname => {
      const result = SignUpSchema.safeParse({ ...validInput, nickname });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toBe(NICKNAME_ERROR_MESSAGE);
      }
    }
  );

  it('비밀번호가 서로 다르면 passwordCheck 오류를 반환한다', () => {
    const result = SignUpSchema.safeParse({
      ...validInput,
      passwordCheck: 'password2',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(['passwordCheck']);
    }
  });
});
