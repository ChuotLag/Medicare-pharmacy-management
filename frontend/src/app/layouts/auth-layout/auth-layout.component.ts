import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-auth-layout',
  standalone: true,
  imports: [RouterOutlet],
  template: '<main><router-outlet /></main>',
  styleUrl: './auth-layout.component.css'
})
export class AuthLayoutComponent {}
