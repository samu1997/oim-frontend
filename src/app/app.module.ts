import { NgModule, isDevMode, provideZoneChangeDetection } from '@angular/core';
import {
  BrowserModule,
  provideClientHydration,
  withEventReplay,
  withNoIncrementalHydration,
} from '@angular/platform-browser';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { RouterModule } from '@angular/router';
import { StoreModule } from '@ngrx/store';
import { EffectsModule } from '@ngrx/effects';
import { StoreDevtoolsModule } from '@ngrx/store-devtools';

import { MaterialModule } from './material.module';
import { AppRoutingModule } from './app-routing.module';
import { SharedModule } from './shared/shared.module';

import { AppComponent } from './app.component';

import { jwtInterceptor } from './core/interceptor/jwt/jwt.interceptor';
import { errorHandlingInterceptor } from './core/interceptor/error-handling/error-handling.interceptor';
import { InventoryEffects } from './core/redux/effects/inventory.effects';
import { inventoryReducer } from './core/redux/reducers/inventory.reducer';

@NgModule({
  declarations: [AppComponent],
  imports: [
    BrowserModule,
    AppRoutingModule,
    MaterialModule,
    SharedModule,
    RouterModule,
    StoreModule.forRoot({ inventory: inventoryReducer }),
    EffectsModule.forRoot([InventoryEffects]),
    StoreDevtoolsModule.instrument({ maxAge: 25, logOnly: !isDevMode() }),
  ],
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideClientHydration(withEventReplay(), withNoIncrementalHydration()),
    provideHttpClient(withInterceptors([jwtInterceptor, errorHandlingInterceptor])),
  ],
  bootstrap: [AppComponent],
  exports: [],
})
export class AppModule {}
