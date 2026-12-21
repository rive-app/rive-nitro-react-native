package com.margelo.nitro.rive

import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Test

class RiveErrorLoggerTest {
  private val previousLevel = RiveLog.minLevel
  private val previousHandler = RiveLog.handler

  @After
  fun restoreLogger() {
    RiveLog.handler = previousHandler
    RiveLog.minLevel = previousLevel
  }

  @Test
  fun filteredMessagesAreNeverEvaluated() {
    RiveLog.minLevel = RiveLogLevel.WARN
    RiveLog.handler = { _, _, _ -> error("Unexpected log") }
    val message = { error("Unexpected message evaluation") }

    RiveErrorLogger.v("tag", message)
    RiveErrorLogger.d("tag", message)
    RiveErrorLogger.i("tag", message)
    RiveLog.minLevel = RiveLogLevel.ERROR
    RiveErrorLogger.w("tag", message)
  }

  @Test
  fun enabledMessagesAreEvaluatedOnceAtTheirEffectiveLevel() {
    val logs = mutableListOf<String>()
    var calls = 0
    RiveLog.handler = { level, tag, message -> logs.add("$level/$tag/$message") }
    val message = { (++calls).toString() }

    RiveLog.minLevel = RiveLogLevel.DEBUG
    RiveErrorLogger.v("tag", message)
    RiveErrorLogger.d("tag", message)
    RiveLog.minLevel = RiveLogLevel.INFO
    RiveErrorLogger.i("tag", message)
    RiveLog.minLevel = RiveLogLevel.WARN
    RiveErrorLogger.w("tag", message)

    assertEquals(4, calls)
    assertEquals(listOf("debug/tag/1", "debug/tag/2", "info/tag/3", "warn/tag/4"), logs)
  }
}
