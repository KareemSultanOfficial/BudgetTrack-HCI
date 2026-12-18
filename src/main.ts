import { Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, RouterOutlet, withComponentInputBinding } from '@angular/router';
import { routes } from './app/app.routes';
import { firebaseProviders } from './app/services/firebase';

@Component({ selector: 'app-root', imports: [RouterOutlet], template: '<router-outlet />' })
class AppComponent {}

async function start() {
  try {
    const providers = await firebaseProviders();
    await bootstrapApplication(AppComponent, {
      providers: [...providers, provideRouter(routes, withComponentInputBinding())]
    });
  } catch (error) {
    const host = document.querySelector('app-root');
    const message = document.createElement('p');
    message.setAttribute('role', 'alert');
    message.style.margin = '32px';
    message.textContent = error instanceof Error && error.message.startsWith('Firebase setup')
      ? error.message : 'BudgetTrack could not start. Check the console and reload the page.';
    host?.replaceChildren(message);
    console.error(error);
  }
}

void start();
