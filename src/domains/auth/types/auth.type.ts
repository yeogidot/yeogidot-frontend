export interface SignUpInput {
  nickname: string;
  email: string;
  password: string;
  password_check: string;
  privacy_policy_agreed: boolean;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface ChangePasswordInput {
  password: string;
  new_password: string;
}

export interface Token {
  token_type: string;
  access_token: string;
}

export interface MyProfile {
  userId: number;
  email: string;
  nickname: string | null;
  nicknameRequired: boolean;
}
