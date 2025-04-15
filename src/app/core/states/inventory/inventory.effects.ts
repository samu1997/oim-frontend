import { Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, map, mergeMap, of } from 'rxjs';

import { InventoryService } from '../../services/inventory/inventory.service';
import * as InventoryActions from './inventory.actions';

@Injectable()
export class InventoryEffects {
  constructor(
    private actions$: Actions,
    private inventoryService: InventoryService,
  ) {}

  loadInventory$ = createEffect(() => {
    return this.actions$.pipe(
      ofType(InventoryActions.loadInventory),
      mergeMap(() =>
        this.inventoryService.getInventoryItems().pipe(
          map(items => {
            console.log('Fetched items:', items);
            return InventoryActions.loadInventorySuccess({ items });
          }),
          catchError(error => of(InventoryActions.loadInventoryFailure({ error }))),
        ),
      ),
    );
  });
}
