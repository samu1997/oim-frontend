import { Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { of } from 'rxjs';
import { catchError, map, mergeMap } from 'rxjs/operators';

import { InventoryService } from '../../services/inventory/inventory.service';
import {
  loadInventory,
  loadInventorySuccess,
  loadInventoryFailure,
  loadCategory,
  loadCategorySuccess,
  loadCategoryFailure,
} from '../actions/inventory.actions';

@Injectable()
export class InventoryEffects {
  constructor(
    private actions$: Actions,
    private inventoryService: InventoryService,
  ) {}

  loadInventory$ = createEffect(() =>
    this.actions$.pipe(
      ofType(loadInventory),
      mergeMap(({ filter }) =>
        this.inventoryService.getInventoryItems(filter).pipe(
          map(items => loadInventorySuccess({ items })),
          catchError(error => of(loadInventoryFailure({ error }))),
        ),
      ),
    ),
  );

  loadCategory$ = createEffect(() =>
    this.actions$.pipe(
      ofType(loadCategory),
      mergeMap(() =>
        this.inventoryService.getCategories().pipe(
          map(category => loadCategorySuccess({ category })),
          catchError(error => of(loadCategoryFailure({ error }))),
        ),
      ),
    ),
  );
}
