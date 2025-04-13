import { NgModule } from '@angular/core';
import { BrowserModule, provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { provideHttpClient, withInterceptors, withFetch } from '@angular/common/http';
import { RouterModule } from '@angular/router';

import { MaterialModule } from './material.module';
import { AppRoutingModule } from './app-routing.module';
import { SharedModule } from './shared/shared.module';

import { AppComponent } from './app.component';

import { jwtInterceptor } from './core/interceptor/jwt/jwt.interceptor';

@NgModule({
  declarations: [AppComponent],
  imports: [BrowserModule, AppRoutingModule, MaterialModule, SharedModule, RouterModule],
  providers: [
    provideClientHydration(withEventReplay()),
    provideHttpClient(withInterceptors([jwtInterceptor]), withFetch()),
  ],
  bootstrap: [AppComponent],
  exports: [],
})
export class AppModule {}
