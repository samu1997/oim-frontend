import { Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { of } from 'rxjs';
import { catchError, map, mergeMap } from 'rxjs/operators';

import { InventoryService } from '../../services/inventory/inventory.service';
import {
  loadInventory,
  loadInventorySuccess,
  loadInventoryFailure,
} from '../actions/inventory.actions';

@Injectable()
export class InventoryEffects {
  loadInventory$ = createEffect(() =>
    this.actions$.pipe(
      ofType(loadInventory),
      mergeMap(() =>
        this.inventoryService.getInventoryItems().pipe(
          map(items => loadInventorySuccess({ items })),
          catchError(error => of(loadInventoryFailure({ error }))),
        ),
      ),
    ),
  );

  constructor(
    private actions$: Actions,
    private inventoryService: InventoryService,
  ) {}
}
