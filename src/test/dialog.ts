/*
 * jsdom (the test environment) knows the <dialog> element but doesn't
 * implement showModal()/close(). This stand-in does the two things our
 * components rely on: toggling `open`, and firing `close` when closed.
 * It doesn't simulate the top layer or the browser's focus trap.
 */
export function installDialogStandIn() {
  const proto = HTMLDialogElement.prototype

  proto.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }

  proto.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
}
