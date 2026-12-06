export interface User {
  _id: string;
  id?: string;
  name: string;
  email: string;
  role: 'admin' | 'employee' | 'superAdmin';
  department?: string;
  profileImage?: string;
  createdAt: Date;
  updatedAt: Date;
}
