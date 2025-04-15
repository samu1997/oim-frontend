import { NgModule, isDevMode } from '@angular/core';
import { BrowserModule, provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { provideHttpClient, withInterceptors, withFetch } from '@angular/common/http';
import { RouterModule } from '@angular/router';
// import { StoreModule } from '@ngrx/store';
// import { EffectsModule } from '@ngrx/effects';
// import { StoreDevtoolsModule } from '@ngrx/store-devtools';

import { MaterialModule } from './material.module';
import { AppRoutingModule } from './app-routing.module';
import { SharedModule } from './shared/shared.module';

import { AppComponent } from './app.component';

import { jwtInterceptor } from './core/interceptor/jwt/jwt.interceptor';
// import { InventoryEffects } from './core/states/inventory/inventory.effects';
// import { inventoryReducer } from './core/states/inventory/inventory.reducer';
@NgModule({
  declarations: [AppComponent],
  imports: [
    BrowserModule,
    AppRoutingModule,
    MaterialModule,
    SharedModule,
    RouterModule,
    // StoreModule.forRoot({ inventory: inventoryReducer }),
    // EffectsModule.forRoot([InventoryEffects]),
    // StoreDevtoolsModule.instrument({ maxAge: 25, logOnly: !isDevMode() }),
  ],
  providers: [
    provideClientHydration(withEventReplay()),
    provideHttpClient(withInterceptors([jwtInterceptor]), withFetch()),
  ],
  bootstrap: [AppComponent],
  exports: [],
})
export class AppModule {}
