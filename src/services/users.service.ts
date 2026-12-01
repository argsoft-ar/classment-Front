import { apiClient } from "./api.client";
import type {
  ChangeOwnPasswordDto,
  ChangeOwnPasswordResult,
  CreateUserDto,
  IStudentImportResult,
  IUserPublic,
  ImportStudentsDto,
  UpdateUserDto,
  UsersQuery,
} from "../interfaces/user.interface";

export const usersService = {
  me: () => apiClient.get<IUserPublic>("/users/me"),
  changeOwnPassword: (dto: ChangeOwnPasswordDto) =>
    apiClient.patch<ChangeOwnPasswordResult>("/users/me/password", dto),
  getAll: (query: UsersQuery = {}) => apiClient.get<IUserPublic[]>("/users", { ...query }),
  getById: (id: string) => apiClient.get<IUserPublic>(`/users/${encodeURIComponent(id)}`),
  create: (dto: CreateUserDto) => apiClient.post<IUserPublic>("/users", dto),
  importStudents: (dto: ImportStudentsDto) =>
    apiClient.post<IStudentImportResult>("/users/students/import", dto),
  update: (id: string, dto: UpdateUserDto) => apiClient.patch<IUserPublic>(`/users/${encodeURIComponent(id)}`, dto),
  deactivate: (id: string) => apiClient.delete<null>(`/users/${encodeURIComponent(id)}`),
};
