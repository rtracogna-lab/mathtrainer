import { Component, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Auth } from '../core/auth';

@Component({
  imports: [FormsModule],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  // Dentro la finestra della home: dopo l'accesso non si cambia pagina, si
  // avvisa chi l'ha aperta.
  readonly embedded = input(false);
  readonly done = output<void>();

  protected utente = '';
  protected pwd = '';
  protected readonly loading = signal(false);
  protected readonly error = signal('');

  protected async submit(): Promise<void> {
    if (!this.utente.trim() || !this.pwd) {
      this.error.set('Inserisci utente e password.');
      return;
    }
    this.loading.set(true);
    this.error.set('');
    try {
      const ok = await this.auth.login(this.utente.trim(), this.pwd);
      if (ok && this.embedded()) {
        this.done.emit();
      } else if (ok) {
        await this.router.navigateByUrl('/');
      } else {
        this.error.set('Utente o password non corretti.');
      }
    } catch {
      this.error.set('Impossibile collegarsi al server. Riprova.');
    } finally {
      this.loading.set(false);
    }
  }
}
