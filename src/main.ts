import { Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';

@Component({
  selector: 'app-root',
  template: '<main style="padding:32px"><h1>BudgetTrack</h1><p>Angular starter - feature integration pending.</p></main>'
})
class AppComponent {}

bootstrapApplication(AppComponent).catch(console.error);
