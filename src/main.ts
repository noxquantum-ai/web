import './style.css'
import { startField } from './field'

document.documentElement.classList.add('js')

const canvas = document.querySelector<HTMLCanvasElement>('.field')
if (canvas) startField(canvas)
