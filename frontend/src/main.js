// Browser entry. Issues 005, 018, 126 and 134.
import {GameApplication} from './app/application.js'
import {startGame} from './app/startup.js'
import {startPwa} from './pwa/install.js'

startPwa()
startGame(GameApplication)
