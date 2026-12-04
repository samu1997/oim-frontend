import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-button',
  standalone: false,
  templateUrl: './button.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './button.component.scss',
})
export class ButtonComponent {
  @Input() CSSClass: string = '';
  @Input() label: string = '';
  @Input() color: 'primary' | 'accent' | 'warn' | 'error' = 'primary';
  @Input() disabled: boolean = false;
  @Input() icon: string = '';
  @Input() buttonStyle:
    | 'mat-raised-button'
    | 'mat-stroked-button'
    | 'mat-flat-button'
    | 'mat-button'
    | 'mat-icon-button' = 'mat-flat-button';

  @Output() buttonClick = new EventEmitter<void>();

  handleClick() {
    this.buttonClick.emit();
  }
}
