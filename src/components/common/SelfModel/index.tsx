import styles from "./index.module.less"
import { translate } from "/@/utils/translate";
export const selfModel = async (title, container, oncreated?) => {

  const html = `<div class="${styles.selfmodel}">
    <h3>${title}</h3>
    <hr>
    <div class="${styles.container}">${container}</div>
    <div class="${styles.footer}">
      <button class="${styles.btn}" id="selfmodelCancel">${translate("system.cancel")}</button>
      <button class="${styles['btn-primary'] +' '+ styles.btn}" id="selfmodelSure">${translate("system.confirm")}</button>
    </div>
  </div>
  <div class="${styles.mask}"></div>
  `

  document.body.insertAdjacentHTML('afterend', html)
  oncreated()
  const cancelBtn = document.getElementById('selfmodelCancel')
  const sureBtn = document.getElementById('selfmodelSure')
  const removeModelEl = () => {
    const selfmodels = document.querySelectorAll(`.${styles.selfmodel}`)
    const masks = document.querySelectorAll(`.${styles.mask}`)
    selfmodels.forEach(selfmodel => selfmodel.remove())
    masks.forEach(mask => mask.remove())

  }
  return new Promise((resolve, reject) => {
    cancelBtn?.addEventListener('click', () => {
      removeModelEl()
      reject()
    })
    sureBtn?.addEventListener('click', () => {
      removeModelEl()
      resolve('')
    })
  })
}
