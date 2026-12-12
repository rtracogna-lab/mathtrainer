import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { Auth } from '../core/auth';
import { HomeComponent } from './home';

describe('HomeComponent login prompt', () => {
  beforeEach(async () => {
    localStorage.removeItem('mathtrainer.user');
    await TestBed.configureTestingModule({ imports: [HomeComponent], providers: [provideRouter([])] }).compileComponents();
  });

  function dialog(fixture: { nativeElement: HTMLElement }): HTMLDialogElement {
    return fixture.nativeElement.querySelector('.login-dialog')!;
  }

  it('asks for user and password when the app opens', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    expect(dialog(fixture).hasAttribute('open')).toBe(true);
    expect(dialog(fixture).querySelector('input[name="utente"]')).toBeTruthy();
    expect(dialog(fixture).querySelector('input[type="password"]')).toBeTruthy();
  });

  it('lets the child play without logging in, and asks only once', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    (dialog(fixture).querySelector('.login-dialog__skip') as HTMLButtonElement).click();
    expect(dialog(fixture).hasAttribute('open')).toBe(false);

    const again = TestBed.createComponent(HomeComponent);
    again.detectChanges();
    expect(dialog(again).hasAttribute('open')).toBe(false);
    expect(TestBed.inject(Auth).loginPromptShown).toBe(true);
  });
});
