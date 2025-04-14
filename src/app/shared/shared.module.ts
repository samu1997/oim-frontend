import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { ButtonComponent } from './components/button/button.component';
import { NavigationComponent } from './navigation/navigation.component';
import { FooterComponent } from './footer/footer.component';
import { MaterialModule } from '../material.module';

@NgModule({
  declarations: [ButtonComponent, NavigationComponent, FooterComponent],
  imports: [CommonModule, MaterialModule],
  exports: [ButtonComponent, NavigationComponent, FooterComponent],
})
export class SharedModule {}
