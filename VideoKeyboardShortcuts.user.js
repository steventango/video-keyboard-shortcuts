// ==UserScript==
// @name         VideoKeyboardShortcuts
// @namespace    https://github.com/steventango/video-keyboard-shortcuts
// @author       Steven Tang
// @description  Video Keyboard Shortcuts for any HTML video element.
// @version      1.13.0
// @updateURL    https://github.com/steventango/video-keyboard-shortcuts/raw/master/VideoKeyboardShortcuts.user.js
// @downloadURL  https://github.com/steventango/video-keyboard-shortcuts/raw/master/VideoKeyboardShortcuts.user.js
// @match        https://www.youtube.com/*
// @match        https://meet.google.com/*
// @match        https://courses.edx.org/*
// @match        file:///*.mp4
// @match        http*://*/*.mp4
// @match        https://youtube.googleapis.com/embed/*
// @match        https://eclass.srv.ualberta.ca/*
// @match        https://*.zoom.us/*
// @match        https://www.twitch.tv/*
// @match        https://ualberta.yuja.com/*
// @match        https://www.instagram.com/*
// @match        https://twitter.com/*
// @match        https://*.twitter.com/*
// @match        https://x.com/*
// @match        https://*.x.com/*
// @grant        none
// ==/UserScript==

const VideoKeyboardShortcuts = {
    elements: [],
    initated: false,
    pip_state: false,
    pip_interval: null,
    keys: new Set(),
    lockedPlaybackRate: null,
    origPlaybackRateDescriptor: null,
    playbackRateObserver: null,
    init() {
        if (!VideoKeyboardShortcuts.initated) {
            document.addEventListener('keydown', VideoKeyboardShortcuts.keydown);
            VideoKeyboardShortcuts.initated = true;
        }
    },
    isX() {
        return /(^|\.)(x|twitter)\.com$/i.test(location.hostname);
    },
    applyLockedPlaybackRate() {
        const rate = VideoKeyboardShortcuts.lockedPlaybackRate;
        const d = VideoKeyboardShortcuts.origPlaybackRateDescriptor;
        if (rate == null || !d) {
            return;
        }
        document.querySelectorAll('video').forEach(v => {
            v.defaultPlaybackRate = rate;
            d.set.call(v, rate);
        });
    },
    lockPlaybackRate(rate) {
        if (!VideoKeyboardShortcuts.isX()) {
            return;
        }
        const proto = HTMLMediaElement.prototype;
        if (!VideoKeyboardShortcuts.origPlaybackRateDescriptor) {
            VideoKeyboardShortcuts.origPlaybackRateDescriptor = Object.getOwnPropertyDescriptor(proto, 'playbackRate');
        }
        const d = VideoKeyboardShortcuts.origPlaybackRateDescriptor;
        VideoKeyboardShortcuts.lockedPlaybackRate = rate;
        Object.defineProperty(proto, 'playbackRate', {
            configurable: true,
            get() {
                return d.get.call(this);
            },
            set() {
                d.set.call(this, VideoKeyboardShortcuts.lockedPlaybackRate);
            }
        });
        VideoKeyboardShortcuts.applyLockedPlaybackRate();
        if (!VideoKeyboardShortcuts.playbackRateObserver) {
            VideoKeyboardShortcuts.playbackRateObserver = new MutationObserver(mutations => {
                const rate = VideoKeyboardShortcuts.lockedPlaybackRate;
                const d = VideoKeyboardShortcuts.origPlaybackRateDescriptor;
                if (rate == null || !d) {
                    return;
                }
                for (const mutation of mutations) {
                    for (const node of mutation.addedNodes) {
                        const videos = [];
                        if (node.nodeName === 'VIDEO') {
                            videos.push(node);
                        } else if (node.querySelectorAll) {
                            videos.push(...node.querySelectorAll('video'));
                        }
                        for (const v of videos) {
                            v.defaultPlaybackRate = rate;
                            d.set.call(v, rate);
                        }
                    }
                }
            });
            VideoKeyboardShortcuts.playbackRateObserver.observe(document.documentElement, {
                childList: true,
                subtree: true
            });
        }
    },
    getElements() {
        VideoKeyboardShortcuts.elements = Array.from(document.querySelectorAll('video')).sort((a, b) => a.paused - b.paused === 0 ? b.clientWidth - a.clientWidth : a.paused - b.paused);
    },
    pip() {
        if (VideoKeyboardShortcuts.pip_state) {
            VideoKeyboardShortcuts.getElements();
            let element = VideoKeyboardShortcuts.elements[0];
            if (element !== document.pictureInPictureElement) {
                element.requestPictureInPicture();
                if (document.domain !== 'meet.google.com') {
                    element.addEventListener('leavepictureinpicture', _ => VideoKeyboardShortcuts.pip_state = false);
                }
            }
        }
    },
    keydown(event) {
        if (VideoKeyboardShortcuts.keys.has(event)) {
            return;
        }
        VideoKeyboardShortcuts.keys.add(event);
        if (["INPUT", "TEXTAREA", "SELECT", "BUTTON"].indexOf(event.target.tagName) < 0) {
            VideoKeyboardShortcuts.getElements();
            if (['www.youtube.com', 'youtube.googleapis.com'].indexOf(document.domain) < 0) {
                switch (event.key) {
                    case 'j':
                        VideoKeyboardShortcuts.elements.map(element => {
                            element.currentTime -= 10;
                        });
                        break;
                    case 'k':
                        VideoKeyboardShortcuts.elements.map(element => {
                            if (element.paused) {
                                element.play();
                            } else {
                                element.pause();
                            }
                        });
                        break;
                    case 'l':
                        VideoKeyboardShortcuts.elements.map(element => {
                            element.currentTime += 10;
                        });
                        break;
                    case 'm':
                        VideoKeyboardShortcuts.elements.map(element => {
                            if (element.muted) {
                                element.muted = false;
                            } else {
                                element.muted = true;
                            }
                        });
                        break;
                    case 'ArrowLeft':
                        VideoKeyboardShortcuts.elements.map(element => {
                            element.currentTime -= 5;
                        });
                        break;
                    case 'ArrowRight':
                        VideoKeyboardShortcuts.elements.map(element => {
                            element.currentTime += 5;
                        });
                        break;
                    default:
                        var number = Number.parseInt(event.key);
                        if (!isNaN(number)) {
                            let percent = number / 10;
                            VideoKeyboardShortcuts.elements.map(element => {
                                element.currentTime = percent * element.duration;
                            });
                        }
                        break;
                }
            }
            switch (event.key) {
                case 'p':
                    VideoKeyboardShortcuts.pip_state = !VideoKeyboardShortcuts.pip_state;
                    if (VideoKeyboardShortcuts.pip_state) {
                        VideoKeyboardShortcuts.pip();
                        VideoKeyboardShortcuts.pip_interval = window.setInterval(VideoKeyboardShortcuts.pip, 100);
                    } else {
                        window.clearInterval(VideoKeyboardShortcuts.pip_interval);
                        if (document.pictureInPictureElement) {
                            document.exitPictureInPicture();
                        }
                    }
                    break;
                case '.':
                    if (event.shiftKey && (event.metaKey || event.ctrlKey)) {
                        const velocity = prompt('Video Playback Rate:') || 1;
                        const rate = Math.min(16, Math.max(0.0625, velocity));
                        if (VideoKeyboardShortcuts.isX()) {
                            VideoKeyboardShortcuts.lockPlaybackRate(rate);
                        } else {
                            VideoKeyboardShortcuts.elements.map(element => {
                                element.playbackRate = rate;
                            });
                        }
                    }
                    break;
                case 't':
                    VideoKeyboardShortcuts.elements.map(element => {
                        const time = prompt('Time HH:MM:SS').split(':').map((v, i, a) => v * 60 ** (a.length - i - 1)).reduce((a, b) => a + b);
                        element.currentTime = time;
                    });
                    break;
                case 'ArrowDown':
                    if (event.metaKey || event.ctrlKey) {
                        VideoKeyboardShortcuts.elements.map(element => {
                            const link = document.createElement("a");
                            link.href = element.currentSrc;
                            link.download = "";
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                            delete link;
                        });
                    }
                    break;
            }
        }
    }
};
VideoKeyboardShortcuts.init();
