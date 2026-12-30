
import { Component } from '@angular/core';
import {
  Router,
  RouterOutlet,
  NavigationEnd
} from '@angular/router';
import { filter } from 'rxjs';
import { Sidebar } from './layouts/sidebar/sidebar';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, Sidebar],
  template: `
    @if (isPublicPage) {
      <router-outlet />
    } @else {
      <div class="app-layout">
        <app-sidebar />

        <main class="main-content">
          <router-outlet />
        </main>
      </div>
    }
  `,
  styleUrl: './app.css'
})
export class App {

  isPublicPage = false;

  constructor(private router: Router) {

    this.isPublicPage = this.router.url.startsWith('/inscription');

    this.router.events
      .pipe(
        filter(event => event instanceof NavigationEnd)
      )
      .subscribe((event) => {
        if (event instanceof NavigationEnd) {
          this.isPublicPage =
            event.urlAfterRedirects.startsWith('/inscription');
        }
      });

  }
}
