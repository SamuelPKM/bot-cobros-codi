'use server';

import { refresh } from 'next/cache';
import { authedRequest } from '@/features/auth/services/authed-api.service';
import { ApiError } from '@/shared/api/api-client';
import { apiRequest } from '@/shared/api/server-api';
import { field, type FormState, UNEXPECTED_ERROR } from '@/shared/forms/form-state.type';
import { SUPPORT_TOPICS, type SupportTopic } from '../interfaces/help.interface';

type SupportField = 'topic' | 'message' | 'name' | 'email';
export type SupportFormState = FormState<SupportField>;

type Read = { ok: true; topic: SupportTopic; message: string } | { ok: false; state: SupportFormState };

function readMessage(form: FormData): Read {
  const topic = field(form, 'topic');
  const message = field(form, 'message');
  const values = { topic, message };
  if (!(topic in SUPPORT_TOPICS)) return { ok: false, state: { values, fieldErrors: { topic: 'Elige de qué se trata.' } } };
  if (message.length < 10)
    return {
      ok: false,
      state: { values, fieldErrors: { message: 'Cuéntanos un poco más: qué intentabas hacer y qué pasó.' } },
    };
  return { ok: true, topic: topic as SupportTopic, message };
}

/** Desde el panel (con sesión). */
export async function sendSupportMessage(_prev: SupportFormState, form: FormData): Promise<SupportFormState> {
  const read = readMessage(form);
  if (!read.ok) return read.state;
  try {
    await authedRequest('/support', {
      method: 'POST',
      body: { topic: read.topic, message: read.message, page: field(form, 'page') || undefined },
    });
  } catch (error) {
    return {
      values: { topic: read.topic, message: read.message },
      formError: error instanceof ApiError ? error.message : UNEXPECTED_ERROR,
    };
  }
  refresh();
  return { notice: 'Listo, recibimos tu mensaje. Te contestamos aquí mismo, en «Tus mensajes».' };
}

/** Sin sesión: la página pública de ayuda. */
export async function sendPublicSupportMessage(_prev: SupportFormState, form: FormData): Promise<SupportFormState> {
  const read = readMessage(form);
  const name = field(form, 'name');
  const email = field(form, 'email');
  if (!read.ok) return { ...read.state, values: { ...read.state.values, name, email } };
  const values = { topic: read.topic, message: read.message, name, email };
  if (name.length < 2) return { values, fieldErrors: { name: 'Escribe tu nombre.' } };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return { values, fieldErrors: { email: 'Escribe un correo válido para poder contestarte.' } };
  try {
    await apiRequest('/public/support', {
      method: 'POST',
      body: { ...values, source: field(form, 'source') === 'plugin' ? 'plugin' : 'web', website: field(form, 'website') },
    });
  } catch (error) {
    return { values, formError: error instanceof ApiError ? error.message : UNEXPECTED_ERROR };
  }
  return { notice: 'Listo, recibimos tu mensaje. Te escribiremos al correo que nos dejaste.' };
}

/** Equipo de soporte: contestar y cerrar. */
export async function replySupportMessage(id: number, _prev: SupportFormState, form: FormData): Promise<SupportFormState> {
  const reply = field(form, 'message');
  if (reply.length < 2) return { fieldErrors: { message: 'Escribe la respuesta.' } };
  try {
    await authedRequest(`/support/${id}/reply`, { method: 'POST', body: { reply } });
  } catch (error) {
    return { values: { message: reply }, formError: error instanceof ApiError ? error.message : UNEXPECTED_ERROR };
  }
  refresh();
  return { notice: 'Respuesta enviada.' };
}

export async function closeSupportMessage(id: number): Promise<void> {
  await authedRequest(`/support/${id}/close`, { method: 'POST' });
  refresh();
}
