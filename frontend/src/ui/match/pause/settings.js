// Pause menu, settings and subpages. See issues 095, 019.

import { jsx } from 'preact/jsx-runtime'
import { OptionRow, SliderRow, toggleOptions } from '../../shared/options.js'
import { ChooseMusic } from '../../music/playback.js'
import { cameraChoices, distanceChoices } from '../../../input/bindings.js'
import { pauseActions } from './actions.js'
import { MenuButton } from '../../shared/controls.js'

const percentLabel = fraction => `${Math.round(fraction * 100)}`;
const speechOptions = [{
  v: "off",
  label: "Off"
}, {
  v: "some",
  label: "Some"
}, {
  v: "plenty",
  label: "Plenty"
}];
function PauseSettings(props) {
  const {
    app
  } = props;
  const settings = app.profile.settings;
  const apply = value => app.updateSettings(value);
  return jsx("div", {
    class: "m-rows ps-quick",
    "data-wrap": "y",
    children: [jsx(SliderRow, {
      id: "set-music",
      label: "Music",
      value: settings.volumes.music,
      min: 0,
      max: 1,
      step: .05,
      show: percentLabel,
      onChange: music => apply({
        volumes: {
          ...settings.volumes,
          music
        }
      })
    }), jsx(ChooseMusic, {}), jsx(SliderRow, {
      id: "set-sfx",
      label: "Court sounds",
      value: settings.volumes.sfx,
      min: 0,
      max: 1,
      step: .05,
      show: percentLabel,
      onChange: sfx => apply({
        volumes: {
          ...settings.volumes,
          sfx
        }
      })
    }), jsx(OptionRow, {
      id: "set-camera",
      label: "Camera",
      value: settings.camera,
      options: cameraChoices,
      onChange: camera => apply({
        camera
      })
    }), jsx(OptionRow, {
      id: "set-distance",
      label: "Camera distance",
      value: settings.cameraDistance,
      options: distanceChoices,
      wrap: false,
      onChange: cameraDistance => apply({
        cameraDistance
      })
    }), jsx(SliderRow, {
      id: "set-shake",
      label: "Camera shake",
      value: settings.shake,
      min: 0,
      max: 1,
      step: .1,
      show: percentLabel,
      onChange: shake => apply({
        shake
      })
    }), jsx(OptionRow, {
      id: "set-meter",
      label: "Release ring",
      value: settings.shotMeter,
      options: toggleOptions,
      onChange: shotMeter2 => apply({
        shotMeter: shotMeter2
      })
    }), jsx(OptionRow, {
      id: "set-tags",
      label: "Names overhead",
      value: settings.nameTags,
      options: toggleOptions,
      onChange: nameTags => apply({
        nameTags
      })
    }), jsx(OptionRow, {
      id: "set-hints",
      label: "Hints",
      value: settings.hints,
      options: toggleOptions,
      onChange: hints => apply({
        hints
      })
    }), jsx(OptionRow, {
      id: "set-trash",
      label: "Trash talk",
      value: settings.trash,
      options: speechOptions,
      onChange: trash => apply({
        trash
      })
    }), jsx(SliderRow, {
      id: "set-size",
      label: "Scoreboard size",
      value: settings.hudScale,
      min: .85,
      max: 1.5,
      step: .05,
      show: percentLabel,
      onChange: hudScale => apply({
        hudScale
      })
    }), pauseActions.settings && jsx("div", {
      class: "m-rows-end",
      children: jsx(MenuButton, {
        id: "set-all",
        onClick: () => pauseActions.settings?.(),
        children: "Everything else"
      })
    })]
  });
}

export { PauseSettings }
