import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import SignUpPage from './SignUpPage';
import { authService } from 'src/apis/services/auth';
import { HttpError } from 'src/types/error.type';

vi.mock('src/apis/services/auth', () => ({
  authService: {
    signUp: vi.fn(),
  },
}));

vi.mock('@components/AppBar/AppBar', () => ({
  default: ({ title }: { title: string }) => (
    <header>
      <h1>{title}</h1>
    </header>
  ),
}));

function renderSignUpPage() {
  return render(
    <MemoryRouter initialEntries={['/signup']}>
      <Routes>
        <Route path="/signup" element={<SignUpPage />} />
        <Route path="/login" element={<div>로그인 화면</div>} />
      </Routes>
    </MemoryRouter>
  );
}

async function fillValidForm(
  screen: Awaited<ReturnType<typeof renderSignUpPage>>
) {
  await screen.getByLabelText('닉네임').fill('바다여행');
  await screen.getByLabelText('이메일').fill('travel@example.com');
  await screen.getByLabelText('비밀번호', { exact: true }).fill('password1');
  await screen
    .getByLabelText('비밀번호 확인', { exact: true })
    .fill('password1');
  await screen.getByRole('checkbox').click();
}

describe('SignUpPage', () => {
  beforeEach(() => {
    vi.mocked(authService.signUp).mockReset();
  });

  it('닉네임을 포함해 회원가입 요청을 보낸다', async () => {
    vi.mocked(authService.signUp).mockResolvedValue({
      data: '회원가입 성공',
      status: 201,
    });
    const screen = await renderSignUpPage();

    await expect.element(screen.getByLabelText('닉네임')).toBeInTheDocument();
    await fillValidForm(screen);
    await screen.getByRole('button', { name: '회원가입' }).click();

    expect(authService.signUp).toHaveBeenCalledWith({
      nickname: '바다여행',
      email: 'travel@example.com',
      password: 'password1',
      password_check: 'password1',
      privacy_policy_agreed: true,
    });
    await expect.element(screen.getByText('회원가입 완료')).toBeInTheDocument();
  });

  it('중복 닉네임 응답(409)을 닉네임 필드 오류로 표시한다', async () => {
    vi.mocked(authService.signUp).mockRejectedValue(
      new HttpError('HTTP 에러', 409, 'NICKNAME_ALREADY_EXISTS')
    );
    const screen = await renderSignUpPage();

    await fillValidForm(screen);
    await screen.getByRole('button', { name: '회원가입' }).click();

    await expect
      .element(screen.getByText('이미 사용 중인 닉네임입니다.'))
      .toBeInTheDocument();
  });
});
