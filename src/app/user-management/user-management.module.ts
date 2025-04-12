import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";

import { UserManagementRoutingModule } from "./user-management-routing.module";
import { AddUserComponent } from './add-user/add-user.component';
import { ListUserComponent } from './list-user/list-user.component';

@NgModule({
  declarations: [
    AddUserComponent,
    ListUserComponent
  ],
  imports: [CommonModule, UserManagementRoutingModule],
})
export class UserManagementModule {}
