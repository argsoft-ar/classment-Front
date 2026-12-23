import { createContext } from "react";
import type { DecodedToken } from "../interfaces/auth.interface";
import type { IInstitutionConfig } from "../interfaces/institution.interface";
import type { IUserPublic } from "../interfaces/user.interface";

export interface AuthContextValue {
  user: DecodedToken | null;
  profile: IUserPublic | null;
  institution: IInstitutionConfig | null;
  isSessionLoading: boolean;
  token: string | null;
  isAuthenticated: boolean;
  login: (token: string) => DecodedToken | null;
  logout: () => void;
  refreshSessionInfo: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
