from datetime import datetime
from sqlalchemy import Column, DateTime, Integer, String, ForeignKey
from sqlalchemy.orm import relationship
from db import Base

# ===================== Design table =================
class Design(Base):
    __tablename__ = 'design'

    id = Column(Integer, primary_key=True, index=True)
    c_id = Column(Integer, ForeignKey('category.id'))
    b_id = Column(Integer, ForeignKey('banner.id'))
    name = Column(String(200))
    price = Column(Integer)
    image = Column(String(500))
    description = Column(String(1000))

    fk_category = relationship('Category', back_populates='fk_design')
    fk_banner = relationship('Banner', back_populates='fk_design')
    fk_images = relationship(
        'DesignImage',
        back_populates='fk_design',
        cascade='all, delete-orphan',
        passive_deletes=True,
        order_by='DesignImage.id',
    )


# ================= Design Image Gallery table ========
class DesignImage(Base):
    __tablename__ = 'design_image'

    id = Column(Integer, primary_key=True, index=True)
    d_id = Column(Integer, ForeignKey('design.id', ondelete='CASCADE'), nullable=False, index=True)
    image = Column(String(500), nullable=False)

    fk_design = relationship('Design', back_populates='fk_images')


# ================= Category table ==================
class Category(Base):
    __tablename__ = 'category'

    id = Column(Integer, primary_key=True, index=True)
    type = Column(String(100))

    fk_design = relationship('Design', back_populates='fk_category')


# ================== Banner table ================
class Banner(Base):
    __tablename__ = 'banner'

    id = Column(Integer, primary_key=True, index=True)
    banner_name = Column(String(150))

    fk_design = relationship('Design', back_populates='fk_banner')


# ================ Arrival table ===================
class Arrival(Base):
    __tablename__ = 'arrival'

    id = Column(Integer, primary_key=True, index=True)
    image = Column(String(500))


# ================ Subscriber table ================
class Subscriber(Base):
    __tablename__ = 'subscriber'

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    email = Column(String(255), nullable=False, unique=True, index=True)
    subscribed_at = Column(DateTime, default=datetime.utcnow)

    fk_reviews = relationship(
        'Review',
        back_populates='fk_subscriber',
        cascade='all, delete-orphan',
        passive_deletes=True,
        order_by='Review.id.desc()',
    )


# ================ Client Review table =============
class Review(Base):
    __tablename__ = 'review'

    id = Column(Integer, primary_key=True, index=True)
    s_id = Column(Integer, ForeignKey('subscriber.id', ondelete='CASCADE'), nullable=False, index=True)
    role = Column(String(100), default='Verified Client')
    rating = Column(Integer, nullable=False)
    comment = Column(String(600), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    fk_subscriber = relationship('Subscriber', back_populates='fk_reviews')
