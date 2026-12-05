// Shapes mirror backend auth/dto/*.java. Optional backend strings arrive as null, not missing.

// RegisterRequestDTO also accepts `phone`; the register form doesn't collect it.
export interface RegisterRequest {
  email: string;
  username: string;
  name?: string;
  surname?: string;
  password: string;
}

export interface RegisterResponse {
  email: string;
  username: string;
  name: string | null;
  surname: string | null;
  phone: string | null;
  accessToken: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  email: string;
  username: string;
  name: string | null;
  surname: string | null;
  imgUrl: string | null;
  accessToken: string;
}

export interface RefreshResponse {
  email: string;
  username: string;
  name: string | null;
  surname: string | null;
  imgUrl: string | null;
  accessToken: string;
}

export interface SessionUser {
  email: string;
  username: string;
  name: string | null;
  surname: string | null;
  imgUrl: string | null;
}

export interface Session {
  accessToken: string;
  /** Epoch ms from the token's `exp` claim; null if it couldn't be read. */
  accessTokenExpiresAt: number | null;
  user: SessionUser;
}
