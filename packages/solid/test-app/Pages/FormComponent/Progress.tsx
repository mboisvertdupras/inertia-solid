import { Form } from '@inertia-solid/solid'
import { createSignal, onSettled } from 'solid-js'

export default () => {
  const [showProgress, setShowProgress] = createSignal<boolean | undefined>(undefined)
  const [nprogressVisible, setNprogressVisible] = createSignal(false)
  const [nprogressAppearances, setNprogressAppearances] = createSignal(0)

  function disableProgress() {
    setShowProgress(false)
  }

  onSettled(() => {
    const observer = new MutationObserver(() => {
      const nprogressElement = document.querySelector('#nprogress') as HTMLElement | null
      const nprogressIsCurrentlyVisible =
        nprogressElement &&
        ('popover' in HTMLElement.prototype
          ? nprogressElement.matches(':popover-open')
          : nprogressElement.style.display !== 'none')

      if (nprogressIsCurrentlyVisible) {
        if (!nprogressVisible()) {
          setNprogressVisible(true)
          setNprogressAppearances((previousCount) => previousCount + 1)
        }
      } else {
        setNprogressVisible(false)
      }
    })

    observer.observe(document.body, { childList: true, subtree: true })

    return () => observer.disconnect()
  })

  return (
    <Form action="/form-component/progress" method="post" showProgress={showProgress()}>
      <h1>Progress</h1>

      <div>
        Nprogress appearances: <span id="nprogress-appearances">{nprogressAppearances()}</span>
      </div>

      <div>
        <button type="button" onClick={disableProgress}>
          Disable Progress
        </button>
        <button type="submit">Submit</button>
      </div>
    </Form>
  )
}
