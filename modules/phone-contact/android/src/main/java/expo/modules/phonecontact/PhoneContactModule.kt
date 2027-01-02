package expo.modules.phonecontact

import android.app.Activity
import android.content.Intent
import android.provider.ContactsContract.CommonDataKinds.Phone
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

private const val PICK_PHONE = 4912

// Opens the phone's own contact list. Android then lets the app read only the number that the person chose,
// so the app needs no permission for contacts.
class PhoneContactModule : Module() {
  private var waiting: Promise? = null

  override fun definition() = ModuleDefinition {
    Name("PhoneContact")

    // Gives { name, phone }, or null when the person goes back
    AsyncFunction("pick") { promise: Promise ->
      waiting?.resolve(null)
      waiting = promise
      try {
        appContext.throwingActivity.startActivityForResult(Intent(Intent.ACTION_PICK, Phone.CONTENT_URI), PICK_PHONE)
      } catch (error: Exception) {
        waiting = null
        promise.reject("ERR_NO_CONTACTS", "The contact list could not be opened", error)
      }
    }

    OnActivityResult { activity, payload ->
      if (payload.requestCode == PICK_PHONE) {
        val promise = waiting
        waiting = null
        val chosen = payload.data?.data
        if (payload.resultCode != Activity.RESULT_OK || chosen == null) {
          promise?.resolve(null)
        } else {
          try {
            val columns = arrayOf(Phone.DISPLAY_NAME, Phone.NUMBER)
            val contact = activity.contentResolver.query(chosen, columns, null, null, null)?.use { row ->
              if (row.moveToFirst()) mapOf("name" to (row.getString(0) ?: ""), "phone" to (row.getString(1) ?: "")) else null
            }
            promise?.resolve(contact)
          } catch (error: Exception) {
            promise?.reject("ERR_NO_CONTACTS", "The contact could not be read", error)
          }
        }
      }
    }
  }
}
