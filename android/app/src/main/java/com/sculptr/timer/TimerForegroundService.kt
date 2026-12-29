package com.sculptr.timer

import android.app.*
import android.content.Intent
import android.os.*
import androidx.core.app.NotificationCompat

class TimerForegroundService : Service() {
    private var timer: CountDownTimer? = null
    private val CHANNEL_ID = "SculptrTimerChannel"

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val duration = intent?.getLongExtra("DURATION_MS", 90000L) ?: 90000L
        
        createNotificationChannel()
        val notification = buildNotification("Rest Timer Active", "Initializing...")
        startForeground(1, notification)

        startTimer(duration)
        return START_STICKY
    }

    private fun startTimer(duration: Long) {
        timer?.cancel()
        timer = object : CountDownTimer(duration, 1000) {
            override fun onTick(millisUntilFinished: Long) {
                val seconds = millisUntilFinished / 1000
                updateNotification("Resting...", "$seconds seconds remaining")
                
                // Trigger "Chrono-Wave" Haptic Pulse every second
                triggerHapticPulse() 
            }

            override fun onFinish() {
                triggerFinishVibration()
                stopForeground(STOP_FOREGROUND_REMOVE)
                stopSelf()
            }
        }.start()
    }

    private fun triggerHapticPulse() {
        val vibrator = getSystemService(VIBRATOR_SERVICE) as Vibrator
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            vibrator.vibrate(VibrationEffect.createOneShot(50, VibrationEffect.DEFAULT_AMPLITUDE))
        }
    }
    
    private fun triggerFinishVibration() {
        val vibrator = getSystemService(VIBRATOR_SERVICE) as Vibrator
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            vibrator.vibrate(VibrationEffect.createWaveform(longArrayOf(0, 200, 100, 200), -1))
        }
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(CHANNEL_ID, "Rest Timer", NotificationManager.IMPORTANCE_LOW)
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(channel)
        }
    }

    private fun buildNotification(title: String, content: String): Notification {
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle(title)
            .setContentText(content)
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .build()
    }

    private fun updateNotification(title: String, content: String) {
        val notification = buildNotification(title, content)
        val manager = getSystemService(NotificationManager::class.java)
        manager.notify(1, notification)
    }
    
    override fun onBind(intent: Intent?): IBinder? = null
}
