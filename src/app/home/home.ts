import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, inject, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Auth } from '../core/auth';
import { Login } from '../login/login';

type Skill = {
  name: string;
  description: string;
  symbol: string;
  route: string;
  /** Etichetta in alto a destra (es. per le abilita' del percorso tabelline). */
  badge?: string;
  /** Scheda nascosta dalla prima pagina: il gioco e la sua pagina restano. */
  hidden?: boolean;
};

@Component({
  selector: 'app-home',
  imports: [RouterLink, Login],
  templateUrl: './home.html',
  styleUrl: './home.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent implements AfterViewInit {
  private readonly auth = inject(Auth);
  private readonly loginDialog = viewChild.required<ElementRef<HTMLDialogElement>>('loginDialog');

  protected readonly skills: Skill[] = [
    { name: 'Tabelline', description: 'Impara a moltiplicare con sicurezza', symbol: 'x', route: '/tabelline', badge: '🧠 Percorso tabelline' },
    { name: 'Addizione', description: 'Metti insieme i numeri', symbol: '+', route: '/addizione', hidden: true },
    { name: 'Sottrazione', description: 'Scopri quanto rimane', symbol: '-', route: '/sottrazione', hidden: true },
    { name: 'Moltiplicazione', description: 'Raggruppa e calcola', symbol: '·', route: '/moltiplicazione', hidden: true },
    { name: 'Divisione', description: 'Distribuisci in parti uguali', symbol: '÷', route: '/divisione', hidden: true },
    { name: 'Giochi', description: 'Il percorso tabelline con Battaglia navale e Ripasso finale e i giochi sui numeri grandi', symbol: '🎮', route: '/giochi' },
  ];
  protected readonly visibleSkills = this.skills.filter((skill) => !skill.hidden);

  /** All'apertura dell'app chiede utente e password, una volta sola: si può anche giocare senza. */
  ngAfterViewInit(): void {
    if (this.auth.loggedIn() || this.auth.loginPromptShown) {
      return;
    }
    this.auth.loginPromptShown = true;
    const dialog = this.loginDialog().nativeElement;
    // showModal manca in qualche browser vecchio (e in jsdom).
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }

  protected closeLogin(): void {
    const dialog = this.loginDialog().nativeElement;
    if (typeof dialog.close === 'function') {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
  }
}
