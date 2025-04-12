import { Component } from "@angular/core";
import { ApiService } from "../../core/services/api/api.service";

@Component({
  selector: "app-list-inventory",
  standalone: false,
  templateUrl: "./list-inventory.component.html",
  styleUrl: "./list-inventory.component.css",
})
export class ListInventoryComponent {
  constructor(private readonly apiService: ApiService) {
    this.apiService.getAllInventory().subscribe((data) => {
      console.log(data);
    });
  }
}
