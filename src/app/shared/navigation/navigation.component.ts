import { Component } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";

@Component({
  selector: "app-navigation",
  standalone: false,
  templateUrl: "./navigation.component.html",
  styleUrl: "./navigation.component.css",
})
export class NavigationComponent {
  constructor(private router: Router, private route: ActivatedRoute) {}

  onClick(id: string) {
    this.router.navigate([id], { relativeTo: this.route });
  }
}
