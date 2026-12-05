import { mount } from 'svelte';
import '../src/lib/style.css';
import Landing from './Landing.svelte';

mount(Landing, { target: document.getElementById('app')! });
