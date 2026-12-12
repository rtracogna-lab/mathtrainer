import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Auth } from '../core/auth';
import { Login } from './login';

describe('Login', () => {
  let fixture: ComponentFixture<Login>;
  let auth: Auth;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Login], providers: [provideRouter([])] }).compileComponents();
    auth = TestBed.inject(Auth);
    fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
  });

  afterEach(() => vi.restoreAllMocks());

  async function submit(utente: string, pwd: string): Promise<void> {
    const element: HTMLElement = fixture.nativeElement;
    const [userInput, pwdInput] = Array.from(element.querySelectorAll('input'));
    userInput.value = utente;
    userInput.dispatchEvent(new Event('input'));
    pwdInput.value = pwd;
    pwdInput.dispatchEvent(new Event('input'));
    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('asks for both user and password', async () => {
    const login = vi.spyOn(auth, 'login');
    await submit('nath17', '');
    expect(login).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('.login__error').textContent).toContain('Inserisci utente e password');
  });

  it('shows an error on wrong credentials', async () => {
    vi.spyOn(auth, 'login').mockResolvedValue(false);
    await submit('nath17', 'sbagliata');
    expect(fixture.nativeElement.querySelector('.login__error').textContent).toContain('non corretti');
  });

  it('goes back to the home after logging in', async () => {
    vi.spyOn(auth, 'login').mockResolvedValue(true);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    await submit('nath17', 'val02');
    expect(auth.login).toHaveBeenCalledWith('nath17', 'val02');
    expect(navigate).toHaveBeenCalledWith('/');
  });
});
